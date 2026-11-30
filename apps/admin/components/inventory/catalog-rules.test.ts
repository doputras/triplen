import assert from 'node:assert/strict'
import { test } from 'node:test'
import { MOTIFS, canRemoveSize, cutFrom, nextNumber, parseRecipeQty, parseSku, skuCode, slugify, variantSku } from './catalog-rules'

test('slugify: lowercase, hyphen-separated, trimmed of hyphens', () => {
  assert.equal(slugify('Edisi Musim Hujan'), 'edisi-musim-hujan')
  assert.equal(slugify('  Garis & polkadot!  '), 'garis-polkadot')
  assert.equal(slugify('--Sky   Gingham--'), 'sky-gingham')
  assert.equal(slugify('Set 02 / Dot'), 'set-02-dot')
})

test('slugify: ASCII only, accents fold to their base letter', () => {
  assert.equal(slugify('Café Crème'), 'cafe-creme')
  assert.equal(slugify('Köln Ñandú'), 'koln-nandu')
})

test('slugify: nothing usable gives an empty string', () => {
  assert.equal(slugify(''), '')
  assert.equal(slugify(' & ! '), '')
})

test('skuCode: first 3 letters of the first word + first letter of the second', () => {
  assert.equal(skuCode('Sky Gingham'), 'SKYG')
  assert.equal(skuCode('Sky Gingham Set'), 'SKYG')
  assert.equal(skuCode('  cherry   dot '), 'CHED')
})

test('skuCode: one word gives its first 4 letters, a short one is padded with X', () => {
  assert.equal(skuCode('Satin'), 'SATI')
  assert.equal(skuCode('Ab'), 'ABXX')
  assert.equal(skuCode('Pu Gingham'), 'PUGX')
})

test('skuCode: A-Z only (accents fold, digits and symbols are dropped), nothing usable gives an empty string', () => {
  assert.equal(skuCode('Café Crème'), 'CAFC')
  assert.equal(skuCode('Set 02 / Dot'), 'SETD')
  assert.equal(skuCode(''), '')
  assert.equal(skuCode('02 &'), '')
})

test('cutFrom: the five cuts give the seed strings', () => {
  assert.deepEqual(cutFrom('SSSL'), { code: 'SSSL', cutLine: 'Short Sleeve · Short Legs', inside: 'Atasan lengan pendek + celana pendek' })
  assert.deepEqual(cutFrom('SSLL'), { code: 'SSLL', cutLine: 'Short Sleeve · Long Legs', inside: 'Atasan lengan pendek + celana panjang' })
  assert.deepEqual(cutFrom('LSSL'), { code: 'LSSL', cutLine: 'Long Sleeve · Short Legs', inside: 'Atasan lengan panjang + celana pendek' })
  assert.deepEqual(cutFrom('LSLL'), { code: 'LSLL', cutLine: 'Long Sleeve · Long Legs', inside: 'Atasan lengan panjang + celana panjang' })
  assert.deepEqual(cutFrom('DRSS'), { code: 'DRSS', cutLine: 'Sleep Dress', inside: 'Satu dress tidur' })
})

test('variantSku: TN-{kode}-{cut}-{size}', () => {
  assert.equal(variantSku('SKYG', 'SSSL', 'M'), 'TN-SKYG-SSSL-M')
  assert.equal(variantSku('RPAI', 'DRSS', 'XXL'), 'TN-RPAI-DRSS-XXL')
})

test('parseSku: reads kode and cut back from a variant SKU', () => {
  assert.deepEqual(parseSku('TN-SKYG-SSSL-M'), { code: 'SKYG', cut: 'SSSL' })
  assert.deepEqual(parseSku('TN-RPAI-DRSS-XXL'), { code: 'RPAI', cut: 'DRSS' })
  assert.equal(parseSku('SKU-1'), undefined)
  assert.equal(parseSku('TN-SKYG-XXXX-M'), undefined)
})

test('nextNumber: highest 2-digit number + 1, zero-padded; non-numeric leftovers are ignored', () => {
  assert.equal(nextNumber(['01', '02', '08']), '09')
  assert.equal(nextNumber(['08', '03']), '09')
  assert.equal(nextNumber(['09']), '10')
  assert.equal(nextNumber([]), '01')
  assert.equal(nextNumber(['x', '']), '01')
  assert.equal(nextNumber(['99']), '100')
})

test('canRemoveSize: only when stock, holds and movements are all 0', () => {
  assert.equal(canRemoveSize({ stock: 0, reserved: 0, movements: 0 }), true)
  assert.equal(canRemoveSize({ stock: 3, reserved: 0, movements: 0 }), false)
  assert.equal(canRemoveSize({ stock: 0, reserved: 1, movements: 0 }), false)
  assert.equal(canRemoveSize({ stock: 0, reserved: 0, movements: 2 }), false)
})

test('MOTIFS: each motif has a store swatch key', () => {
  assert.deepEqual(
    MOTIFS.map((m) => [m.value, m.swatch]),
    [['gingham', 'sky'], ['dot', 'dot'], ['stripe', 'stripe'], ['satin', 'satin'], ['dress', 'paisley']],
  )
})

test('parseRecipeQty: comma or dot, up to 3 decimals, empty = unused, 0 and junk refused', () => {
  assert.equal(parseRecipeQty('2,4'), 2.4)
  assert.equal(parseRecipeQty(' 2.455 '), 2.455)
  assert.equal(parseRecipeQty(''), null)
  assert.ok(Number.isNaN(parseRecipeQty('0')))
  assert.ok(Number.isNaN(parseRecipeQty('2.4555')))
  assert.ok(Number.isNaN(parseRecipeQty('-1')))
  assert.ok(Number.isNaN(parseRecipeQty('abc')))
})
