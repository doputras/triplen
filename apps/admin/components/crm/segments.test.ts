import assert from 'node:assert/strict'
import { test } from 'node:test'
import { daysBetween, lastLabel, matchesQuery, segmentOf } from './segments'

test('segmentOf: at risk first, then VIP, Loyal, Hadiah, otherwise Baru', () => {
  const c = { orders: 1, ltvIdr: 319_000, daysSinceLast: 2, gift: false }
  assert.equal(segmentOf(c), 'Baru')
  assert.equal(segmentOf({ ...c, daysSinceLast: null, orders: 0, ltvIdr: 0 }), 'Baru')
  assert.equal(segmentOf({ ...c, daysSinceLast: 94, orders: 3, ltvIdr: 897_000 }), 'Berisiko')
  assert.equal(segmentOf({ ...c, daysSinceLast: 94, ltvIdr: 9_000_000 }), 'Berisiko')
  assert.equal(segmentOf({ ...c, orders: 8, ltvIdr: 2_940_000 }), 'VIP')
  assert.equal(segmentOf({ ...c, orders: 4, ltvIdr: 1_280_000 }), 'Loyal')
  assert.equal(segmentOf({ ...c, orders: 2, ltvIdr: 718_000, gift: true }), 'Hadiah')
})

test('daysBetween and lastLabel follow the WIB calendar', () => {
  const now = new Date('2026-10-20T03:00:00Z') // 10.00 WIB
  assert.equal(daysBetween(new Date('2026-10-19T17:30:00Z'), now), 0) // 00.30 WIB the same day
  assert.equal(daysBetween(new Date('2026-10-19T16:30:00Z'), now), 1) // 23.30 WIB the day before
  assert.deepEqual([null, 0, 5, 36, 94, 121].map(lastLabel), ['—', 'Hari ini', '5 hari lalu', '1 bulan lalu', '94 hari lalu', '121 hari lalu'])
})

test('matchesQuery: name, city and WhatsApp as 08… or 628…', () => {
  const c = { name: 'Nadia Putri', city: 'Bandung', phone: '6281200000001' }
  assert.ok(matchesQuery(c, ''))
  assert.ok(matchesQuery(c, 'nadia'))
  assert.ok(matchesQuery(c, 'BANDUNG'))
  assert.ok(matchesQuery(c, '0812-0000'))
  assert.ok(matchesQuery(c, '6281200'))
  assert.ok(!matchesQuery(c, 'surabaya'))
  assert.ok(!matchesQuery(c, '0899'))
})
