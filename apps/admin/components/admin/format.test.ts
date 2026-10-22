import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatDateID, formatIDRShort, formatPhone, startOfMonthWIB } from './format'

test('formatIDRShort: jt, rb, M, plain and negative', () => {
  assert.equal(formatIDRShort(12_400_000), 'Rp 12,4 jt')
  assert.equal(formatIDRShort(86_400_000), 'Rp 86,4 jt')
  assert.equal(formatIDRShort(315_000), 'Rp 315 rb')
  assert.equal(formatIDRShort(2_940_000, 2), 'Rp 2,94 jt')
  assert.equal(formatIDRShort(1_250_000_000), 'Rp 1,3 M')
  assert.equal(formatIDRShort(850), 'Rp 850')
  assert.equal(formatIDRShort(-900_000), '−Rp 900 rb')
})

test('formatDateID: Bahasa Indonesia in WIB', () => {
  const d = new Date('2026-10-19T14:12:00Z') // 21.12 WIB
  assert.equal(formatDateID(d, 'long'), 'Senin, 19 Oktober 2026')
  assert.equal(formatDateID(d, 'medium'), '19 Okt 2026')
  assert.equal(formatDateID(d, 'datetime'), '19 Okt · 21.12')
})

test('startOfMonthWIB: midnight of the 1st in WIB', () => {
  assert.equal(startOfMonthWIB(new Date('2026-10-20T03:00:00Z')).toISOString(), '2026-09-30T17:00:00.000Z')
})

test('formatPhone: local format from 62…', () => {
  assert.equal(formatPhone('6281200000001'), '0812-0000-0001')
})
