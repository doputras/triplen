import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coverDays, restockPlan, restockTip } from './insights'
import { weightedAverageCost } from './stock'

test('coverDays: stock over the daily pace, null without sales', () => {
  assert.equal(coverDays(10, 30), 10)
  assert.equal(coverDays(10, 0), null)
})

test('restockPlan: low sizes get enough for 30 days, healthy sizes none', () => {
  const plan = restockPlan([
    { size: 'S', available: 8, sold30: 2 }, // 120 days of cover
    { size: 'M', available: 0, sold30: 15 }, // out, sells 0.5 a day: 15 for 30 days
    { size: 'L', available: 2, sold30: 0 }, // under the limit, never sold: minimum batch
    { size: 'XL', available: 5, sold30: 20 }, // 7 days of cover: 20 - 5 = 15
  ])
  assert.deepEqual(plan, [
    { size: 'M', available: 0, qty: 15 },
    { size: 'L', available: 2, qty: 6 },
    { size: 'XL', available: 5, qty: 15 },
  ])
  assert.equal(restockTip(plan), 'M habis, L tersisa 2 dan XL tersisa 5. Pesan 15 M, 6 L dan 15 XL supaya cukup 30 hari.')
})

test('weightedAverageCost: (stock*cost + qty*newCost) / (stock+qty), rounded', () => {
  assert.equal(weightedAverageCost(14, 121_500, 10, 130_000), 125_042)
  assert.equal(weightedAverageCost(0, 0, 5, 100_000), 100_000)
})
