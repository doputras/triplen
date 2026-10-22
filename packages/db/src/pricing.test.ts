import assert from 'node:assert/strict'
import { test } from 'node:test'
import { orderTotal, voucherDiscount, voucherProblem } from './pricing'

const base = { percentOff: null, amountOffIdr: null, minSubtotalIdr: 0, active: true, expiresAt: null }

test('percent voucher floors to whole Rupiah', () => {
  assert.equal(voucherDiscount(289_999, { ...base, percentOff: 10 }), 28_999)
})

test('amount voucher never exceeds subtotal', () => {
  assert.equal(voucherDiscount(30_000, { ...base, amountOffIdr: 50_000 }), 30_000)
})

test('expired, inactive and under-minimum vouchers give nothing', () => {
  const now = new Date('2026-10-20T00:00:00Z')
  assert.equal(voucherDiscount(500_000, { ...base, percentOff: 10, expiresAt: new Date('2026-10-19') }, now), 0)
  assert.equal(voucherDiscount(500_000, { ...base, percentOff: 10, active: false }), 0)
  assert.equal(voucherProblem(100_000, { ...base, percentOff: 10, minSubtotalIdr: 300_000 }), 'min_subtotal')
})

test('total = subtotal - discount + shipping', () => {
  assert.equal(orderTotal(718_000, 71_800, 25_000), 671_200)
})
