import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GROSS_SALES, JOURNAL, TRIAL_BALANCE } from '../../app/(studio)/akuntansi/sample-data'
import { isBalanced, pphFinal, totals } from './ledger'

test('every sample journal entry balances: debit equals credit', () => {
  for (const e of JOURNAL) assert.ok(isBalanced(totals(e.lines)), `${e.no} is out of balance`)
})

test('sample trial balance: total debit equals total credit', () => {
  const t = totals(TRIAL_BALANCE)
  assert.equal(t.debit, t.credit)
  assert.equal(t.debit, 316_882_000) // the design's total
})

test('isBalanced catches an off-by-one and an empty ledger', () => {
  assert.equal(isBalanced(totals([{ debit: 100, credit: 0 }, { debit: 0, credit: 99 }])), false)
  assert.equal(isBalanced(totals([])), false)
})

test('PPh final UMKM is 0,5% of the sample gross sales', () => {
  assert.equal(pphFinal(GROSS_SALES), 432_000)
  assert.equal(pphFinal(333), 2) // rounds to the rupiah
})
