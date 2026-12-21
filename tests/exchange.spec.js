import { Buffer } from 'node:buffer'
import { test, expect } from '@playwright/test'
import { PNG } from 'pngjs'
import jsQR from 'jsqr'
import { readFile } from 'node:fs/promises'

// Intercept the SDK at the network boundary. Never create test groups in production.
async function firestore(context, rejected = false) {
  const records = new Map()
  const now = '2026-12-21T00:00:00Z'
  await context.route('https://firestore.googleapis.com/**', async (route) => {
    const request = route.request()
    const body = request.postDataJSON()
    const endpoint = new URL(request.url()).pathname.split(':').pop()
    if (rejected)
      return route.fulfill({
        status: 403,
        json: { error: { code: 403, message: 'Permission denied', status: 'PERMISSION_DENIED' } },
      })
    if (endpoint === 'commit') {
      for (const { update } of body.writes)
        records.set(update.name, { ...update, createTime: now, updateTime: now })
      return route.fulfill({
        json: { commitTime: now, writeResults: body.writes.map(() => ({ updateTime: now })) },
      })
    }
    if (endpoint === 'batchGet') {
      return route.fulfill({
        json: body.documents.map((name) =>
          records.has(name)
            ? { found: records.get(name), readTime: now }
            : { missing: name, readTime: now },
        ),
      })
    }
    if (endpoint === 'runQuery') {
      const id = body.structuredQuery.where.fieldFilter.value.stringValue
      const docs = Array.from(records.values()).filter(
        (item) => item.fields.groupId?.stringValue === id,
      )
      return route.fulfill({ json: docs.map((document) => ({ document, readTime: now })) })
    }
    return route.abort()
  })
  return records
}

async function fits(page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(
    true,
  )
}

test('draw, copy, scan and print, then reveal and hide the same match', async ({
  page,
  context,
  baseURL,
}, info) => {
  const records = await firestore(context)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await page.getByRole('link', { name: 'Start an exchange' }).click()
  await page.getByLabel('Group name').fill('December club')
  const names = ['Alice', 'Bob', 'Casey', 'Daniel with a long last name', 'Zoë', 'Eva', 'Lina']
  for (const [i, name] of names.entries()) {
    if (i >= 3) await page.getByRole('button', { name: 'Add participant' }).click()
    await page.getByLabel('Participant ' + (i + 1), { exact: true }).fill(name)
  }
  await page.getByRole('button', { name: 'Draw names' }).click()
  await expect(page.getByRole('heading', { name: 'December club' })).toBeVisible()
  expect(records.size).toBe(8)
  const groupId = page.url().split('/').pop()
  const data = [...records.values()]
  expect(data.find((d) => d.name.endsWith('/groups/' + groupId)).fields.name.stringValue).toBe(
    'December club',
  )
  const assignments = data.filter((d) => d.name.includes('/assignments/'))
  expect(assignments.map((d) => d.fields.receiver.stringValue).sort()).toEqual([...names].sort())
  for (const { fields } of assignments) {
    expect(fields.giver.stringValue).not.toBe(fields.receiver.stringValue)
    expect(fields.groupId.stringValue).toBe(groupId)
    expect(fields.groupName.stringValue).toBe('December club')
    expect(fields.createdAt.timestampValue).toBeTruthy()
  }
  const record = assignments.find((d) => d.fields.giver.stringValue === 'Alice')
  const url = baseURL + '/reveal/' + record.name.split('/').pop()
  await page.getByRole('button', { name: 'Copy link for Alice' }).click()
  await expect(page.getByRole('button', { name: 'Copied Alice' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url)
  await fits(page)
  await page.screenshot({ path: info.outputPath('share.png'), fullPage: true })
  await page.getByTitle('Show QR for Alice').click()
  const qr = await page.getByAltText('QR code for Alice').getAttribute('src')
  const image = PNG.sync.read(Buffer.from(qr.split(',')[1], 'base64'))
  expect(jsQR(image.data, image.width, image.height).data).toBe(url)
  await page.getByRole('button', { name: 'Close' }).click()
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download PDF' }).click()
  const pdf = await pending
  const file = info.outputPath('cards.pdf')
  await pdf.saveAs(file)
  const content = (await readFile(file)).toString('latin1')
  expect(content.startsWith('%PDF-')).toBe(true)
  expect(content.match(/\/Type\s*\/Page\b/g)).toHaveLength(2)
  const pop = page.waitForEvent('popup')
  await page.getByTitle('Open link for Alice').click()
  const reveal = await pop
  await expect(reveal).toHaveURL(url)
  await expect(reveal.getByRole('heading', { name: 'Hi, Alice!' })).toBeVisible()
  const receiver = reveal.getByRole('heading', {
    name: record.fields.receiver.stringValue,
    exact: true,
  })
  await expect(receiver).toHaveCount(0)
  await reveal.getByRole('button', { name: 'Reveal my match' }).click()
  await expect(receiver).toBeVisible()
  await fits(reveal)
  await reveal.getByRole('button', { name: 'Hide match' }).click()
  await expect(receiver).toHaveCount(0)
  await reveal.getByRole('button', { name: 'Reveal my match' }).click()
  await expect(receiver).toBeVisible()
  const next = assignments.find((d) => d.fields.giver.stringValue === 'Bob')
  const nextId = next.name.split('/').pop()
  let resume
  const paused = new Promise((resolve) => { resume = resolve })
  await reveal.route('**/documents:batchGet', async (route) => {
    await paused
    await route.fallback()
  })
  const loading = reveal.waitForRequest('**/documents:batchGet')
  await reveal.evaluate((id) => {
    history.pushState({}, '', '/reveal/' + id)
    window.dispatchEvent(new PopStateEvent('popstate'))
  }, nextId)
  await loading
  expect(await receiver.count()).toBe(0)
  resume()
  await expect(reveal.getByRole('heading', { name: 'Hi, Bob!' })).toBeVisible()
  await expect(reveal.getByRole('button', { name: 'Reveal my match' })).toBeVisible()
})

test('validation and a denied write preserve the group for correction', async ({
  page,
  context,
}) => {
  await firestore(context, true)
  await page.goto('/create')
  const submit = page.getByRole('button', { name: 'Draw names' })
  await submit.click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByLabel('Group name').fill('Dinner')
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('three')
  for (const [i, value] of ['Sam', 'Jo', 'sam'].entries())
    await page.getByLabel('Participant ' + (i + 1), { exact: true }).fill(value)
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('initial')
  await page.getByLabel('Participant 3', { exact: true }).fill('Sam K')
  await submit.click()
  await expect(page.getByRole('alert')).toContainText('denied')
  await expect(page.getByLabel('Group name')).toHaveValue('Dinner')
  await expect(submit).toBeEnabled()
})

test('stale personal link explains how to recover', async ({ page, context }) => {
  await firestore(context)
  await page.goto('/reveal/old')
  await expect(page.getByRole('alert')).toContainText('resend')
  await page.getByRole('link', { name: 'Back home' }).click()
  await expect(page).toHaveURL('/')
})

test('retry loads a pre-existing draw after a failed connection', async ({ page, context }) => {
  const records = await firestore(context)
  await context.route(
    'https://firestore.googleapis.com/**',
    (route) => {
      const name = route.request().postDataJSON().documents[0]
      const fields = {
        giver: { stringValue: 'Ada' },
        receiver: { stringValue: 'Ravi' },
        groupName: { stringValue: 'Cabin weekend' },
      }
      records.set(name, { name, fields, updateTime: '2025-12-12T00:00:00Z' })
      return route.abort('internetdisconnected')
    },
    { times: 1 },
  )
  await page.goto('/reveal/existing')
  await expect(page.getByRole('alert')).toContainText('connection')
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.getByRole('heading', { name: 'Hi, Ada!' })).toBeVisible()
  await expect(page.getByText('Ravi')).toHaveCount(0)
  await page.getByRole('button', { name: 'Reveal my match' }).click()
  await expect(page.getByText('Ravi')).toBeVisible()
})

test('repeated submits create one group and Back wins over a delayed save', async ({ page, context }) => {
  const records = await firestore(context)
  let finish
  const pending = new Promise((resolve) => { finish = resolve })
  await page.route('**/documents:commit', async (route) => {
    await pending
    await route.fallback()
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Start an exchange' }).click()
  await page.getByLabel('Group name').fill('Slow draw')
  for (const i of [1, 2, 3]) {
    await page.getByLabel('Participant ' + i, { exact: true }).fill('Guest ' + i)
  }
  const committed = page.waitForResponse('**/documents:commit')
  await page.locator('.create form').evaluate((form) => {
    form.requestSubmit()
    form.requestSubmit()
  })
  await expect(page.getByRole('button', { name: /Drawing names/ })).toBeDisabled()
  await page.goBack()
  await expect(page.getByRole('link', { name: 'Start an exchange' })).toBeVisible()
  finish()
  await committed
  await page.waitForLoadState('networkidle')
  expect(records.size).toBe(4)
  await expect(page).toHaveURL('/')
})
