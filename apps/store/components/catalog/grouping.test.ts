import assert from 'node:assert/strict'
import { test } from 'node:test'
import { groupByCollection } from './grouping'
import type { StoreCollection, StoreProduct } from './types'

const collection = (id: string) => ({ id, slug: id }) as StoreCollection
const product = (slug: string, collectionId: string | null) => ({ slug, collectionId }) as StoreProduct

test('groupByCollection: collections in order, each followed by its sets, the rest last without a card', () => {
  const groups = groupByCollection(
    [product('a1', 'a'), product('loose', null), product('b1', 'b'), product('a2', 'a')],
    [collection('b'), collection('a')],
  )
  assert.deepEqual(
    groups.map((g) => [g.collection?.id ?? null, g.products.map((p) => p.slug)]),
    [
      ['b', ['b1']],
      ['a', ['a1', 'a2']],
      [null, ['loose']],
    ],
  )
})

test('groupByCollection: a collection with no sets here is skipped, and no empty tail group', () => {
  const groups = groupByCollection([product('a1', 'a')], [collection('empty'), collection('a')])
  assert.deepEqual(
    groups.map((g) => g.collection?.id),
    ['a'],
  )
})
