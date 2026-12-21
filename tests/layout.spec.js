import { test, expect } from '@playwright/test'

async function checkWidth(page) {
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test('help, theme and layout work across sizes', async ({ page }, info) => {
  await page.goto('/')
  const home = page.getByRole('link', { name: 'Start an exchange' })
  await expect(home).toBeInViewport()
  await page.getByRole('button', { name: 'Shake the snow globe' }).click()
  await checkWidth(page)
  await page.getByRole('button', { name: 'Switch to light mode' }).click()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Switch to dark mode' })).toBeVisible()
  await page.getByRole('button', { name: 'How it works' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(page.locator('.globe')).toHaveCSS('opacity', '1')
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  )
  for (const width of [320, 390, 730, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await checkWidth(page)
    await expect(home).toBeInViewport()
    if (width === 320 || width === 1024)
      await page.screenshot({ path: info.outputPath('light-' + width + '.png') })
  }
  await page.setViewportSize({ width: 320, height: 640 })
  await home.click()
  await page.getByLabel('Group name').fill('Christmas')
  await page.getByLabel('Participant 3', { exact: true }).press('Enter')
  await expect(page.getByLabel('Participant 4', { exact: true })).toBeFocused()
  await page.getByRole('button', { name: 'Remove participant 4' }).click()
  await expect(page.getByLabel('Participant 4', { exact: true })).toHaveCount(0)
  await checkWidth(page)
})
