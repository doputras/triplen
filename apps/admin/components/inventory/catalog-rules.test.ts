import assert from 'node:assert/strict'
import { test } from 'node:test'
import { slugify } from './catalog-rules'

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
