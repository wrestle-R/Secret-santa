import assert from 'node:assert/strict'
import test from 'node:test'
import { prepareGroup, draw } from '../src/lib/exchange.js'

test('trims names and ignores blank rows', () => {
  assert.deepEqual(prepareGroup('   Work party ', [' A ', 'B', ' C', '', ' ']), {
    name: 'Work party',
    participants: ['A', 'B', 'C'],
  })
})
test('rejects groups with too few players and ambiguous names', () => {
  assert.throws(() => prepareGroup(' ', ['A', 'B', 'C']))
  assert.throws(() => prepareGroup('Work', ['A', 'B', ' ']))
  assert.throws(() => prepareGroup('Work', ['A', 'B', ' a ']))
  assert.throws(() => prepareGroup('Work', ['A', 'René', 'Rene\u0301']))
  for (const duplicate of ['Sam  K', 'Sam\u00a0K', 'Ｓam K', 'Sam K\u200b']) {
    assert.throws(() => prepareGroup('Work', ['Sam K', 'B', duplicate]), /Two people/)
  }
  assert.throws(() => prepareGroup('Work', ['A', 'B', '\u200b']), /visible name/)
  assert.throws(() => prepareGroup('Work', Array.from({ length: 500 }, (_, i) => String(i))), /499/)
  assert.throws(() => draw(['A', 'B', 'A']))
})
test('each participant gives and receives exactly once without self-matches', () => {
  for (const count of [3, 4, 5, 12, 101]) {
    const names = Array.from({ length: count }, (_, i) => String(i))
    for (let run = 0; run < 100; run++) {
      const pairs = draw([...names])
      assert.equal(pairs.length, count)
      assert.deepEqual(new Set(pairs.map((p) => p.giver)), new Set(names))
      assert.deepEqual(new Set(pairs.map((p) => p.receiver)), new Set(names))
      assert.ok(pairs.every((p) => p.receiver !== p.giver))
    }
  }
})

import { exchangePath } from '../src/lib/platform.js'

test('the app only accepts exchange routes on the production host', () => {
  assert.equal(
    exchangePath('https://secret-santaclaus.vercel.app/reveal/existing'),
    '/reveal/existing',
  )
  assert.equal(
    exchangePath('https://secret-santaclaus.vercel.app/share/id?anything=1'),
    '/share/id',
  )
  assert.equal(exchangePath('https://example.org/reveal/existing'), null)
  assert.equal(exchangePath('https://secret-santaclaus.vercel.app/create'), null)
  assert.equal(exchangePath('invalid'), null)
})
