import assert from 'node:assert/strict'
import { test } from 'node:test'
import { coverageSets, formatDelta, formatQty, isLow, level, parseQuantity, swatchMode } from './materials'

test('coverageSets: floor of on hand over the size-M quantity (seed: Katun gingham sky, 42 m, M 2,2 m -> 19 set)', () => {
  assert.equal(coverageSets(42, [{ size: 'M', quantity: 2.2 }]), 19)
  assert.equal(coverageSets(0, [{ size: 'M', quantity: 2.2 }]), 0)
})

test('coverageSets: only the M rows count when there are any, averaged over the active sets', () => {
  assert.equal(
    coverageSets(50, [
      { size: 'M', quantity: 2 },
      { size: 'M', quantity: 3 },
      { size: 'XXL', quantity: 9 },
    ]),
    20, // 50 / 2.5
  )
})

test('coverageSets: without an M row, the average over all sizes', () => {
  assert.equal(
    coverageSets(50, [
      { size: 'S', quantity: 2 },
      { size: 'L', quantity: 3 },
    ]),
    20,
  )
})

test('coverageSets: no recipe, no estimate', () => {
  assert.equal(coverageSets(42, []), null)
})

test('coverageSets: a whole number of sets is not lost to floating point (0,3 ÷ 0,1 is 2,999… in JS)', () => {
  assert.equal(coverageSets(0.3, [{ size: 'M', quantity: 0.1 }]), 3)
})

test('level: onHand / (3 x reorderBelow), capped at 1 (seed: sage 18 m, threshold 20 -> 0,3)', () => {
  assert.equal(level(18, 20), 0.3)
  assert.equal(level(30, 20), 0.5)
  assert.equal(level(60, 20), 1)
  assert.equal(level(500, 20), 1)
  assert.equal(level(0, 20), 0)
})

test('level: no bar without a threshold', () => {
  assert.equal(level(18, null), null)
  assert.equal(level(18, 0), null)
})

test('isLow: at or below the threshold; never without one', () => {
  assert.equal(isLow(18, 20), true)
  assert.equal(isLow(20, 20), true)
  assert.equal(isLow(21, 20), false)
  assert.equal(isLow(0, null), false)
  assert.equal(isLow(0, 0), false)
})

test('formatQty: Indonesian numbers with the unit', () => {
  assert.equal(formatQty(42, 'm'), '42 m')
  assert.equal(formatQty(2.5, 'm'), '2,5 m')
  assert.equal(formatQty(1200, 'pcs'), '1.200 pcs')
  assert.equal(formatQty(0.1 + 0.2, 'm'), '0,3 m')
})

test('swatchMode: which of the three ways a stored swatch was set', () => {
  assert.equal(swatchMode(null), 'none')
  assert.equal(swatchMode(''), 'none')
  assert.equal(swatchMode('sage'), 'key')
  assert.equal(swatchMode('#e0559a'), 'hex')
  assert.equal(swatchMode('/uploads/materials/a.jpg'), 'photo')
  assert.equal(swatchMode('https://x.supabase.co/storage/v1/object/public/catalog/materials/a.webp'), 'photo')
})

test('parseQuantity: comma or dot decimals, at most two; a sign only when signed', () => {
  assert.equal(parseQuantity('12'), 12)
  assert.equal(parseQuantity(' 2,5 '), 2.5)
  assert.equal(parseQuantity('2.5'), 2.5)
  assert.equal(parseQuantity('0,07'), 0.07)
  assert.equal(parseQuantity('0'), 0)
  assert.equal(parseQuantity('-3', true), -3)
  assert.equal(parseQuantity('−2,5', true), -2.5) // the typographic minus the form hint shows
  assert.equal(parseQuantity('+4', true), 4)
  for (const bad of ['', ' ', 'abc', '2,555', '1.200', '1,2,3', '2 m', ',5', '12345678', '--3']) assert.equal(parseQuantity(bad, true), null, bad)
  assert.equal(parseQuantity('-3'), null, 'a sign is not a quantity received or sent')
  assert.equal(parseQuantity('+3'), null)
})

test('formatDelta: signed quantity with unit and a real minus sign', () => {
  assert.equal(formatDelta(50, 'm'), '+50 m')
  assert.equal(formatDelta(-2.5, 'm'), '−2,5 m')
  assert.equal(formatDelta(-1200, 'pcs'), '−1.200 pcs')
})
