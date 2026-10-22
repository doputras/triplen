import type { StoreCollection, StoreProduct } from './types'

export type ProductGroup = { collection: StoreCollection | null; products: StoreProduct[] }

/**
 * The grid's default view: each live collection in its order, followed by its sets; sets without a collection
 * come last under no card. A collection with no sets on the page is skipped.
 */
export function groupByCollection(products: StoreProduct[], collections: StoreCollection[]): ProductGroup[] {
  const groups = collections.map((collection) => ({ collection, products: products.filter((p) => p.collectionId === collection.id) })).filter((g) => g.products.length > 0)
  const rest = products.filter((p) => !collections.some((c) => c.id === p.collectionId))
  return rest.length ? [...groups, { collection: null, products: rest }] : groups
}
