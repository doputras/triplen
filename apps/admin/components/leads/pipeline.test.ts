import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatAgo, isLate, maskPhone, replyTemplates, waitMinutes, waLink } from './pipeline'

test('formatAgo: minutes, hours with minutes, days', () => {
  assert.equal(formatAgo(8), '8m')
  assert.equal(formatAgo(46), '46m')
  assert.equal(formatAgo(134), '2j 14m')
  assert.equal(formatAgo(240), '4j')
  assert.equal(formatAgo(1440), '1 hari')
  assert.equal(formatAgo(2 * 1440 + 90), '2 hari')
})

test('isLate: only an unanswered "baru" lead past the limit', () => {
  assert.equal(isLate('baru', 134), true)
  assert.equal(isLate('baru', 46), false)
  assert.equal(isLate('dihubungi', 1440), false)
  const now = Date.parse('2026-10-20T10:00:00Z')
  assert.equal(waitMinutes({ receivedAt: now - 134 * 60_000 }, now), 134)
})

test('waLink and maskPhone', () => {
  assert.equal(waLink('+62 857-0000-2210', 'Halo Rina, ini tabel ukuran?'), 'https://wa.me/6285700002210?text=Halo%20Rina%2C%20ini%20tabel%20ukuran%3F')
  assert.equal(waLink('6285700002210'), 'https://wa.me/6285700002210')
  assert.equal(maskPhone('6285700002210'), '+62 857 •••• 2210')
})

test('replyTemplates: own templates win, defaults greet by first name', () => {
  const own = [{ label: 'x', text: 'y' }]
  assert.equal(replyTemplates({ name: 'Rina Setiawati', templates: own }), own)
  const defaults = replyTemplates({ name: 'Larasati W.' })
  assert.equal(defaults.length, 3)
  assert.ok(defaults.every((t) => t.text.startsWith('Halo Larasati,')))
})
