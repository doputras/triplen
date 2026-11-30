import { collections, db, products } from '@triplen/db'
import { asc, desc, eq, getTableColumns } from 'drizzle-orm'
import { nextNumber } from '@/components/inventory/catalog-rules'

/** Every collection in store order (the "Urutan" the store sorts by), with how many sets point at it, whatever their status. */
export async function listCollections() {
  return db
    .select({ ...getTableColumns(collections), setCount: db.$count(products, eq(products.collectionId, collections.id)) })
    .from(collections)
    .orderBy(asc(collections.sortOrder), desc(collections.createdAt))
}

export type CollectionRow = Awaited<ReturnType<typeof listCollections>>[number]

export async function getCollection(id: string) {
  return db.query.collections.findFirst({ where: eq(collections.id, id) })
}

/** The sets assigned to a collection (the assignment itself is made on the set form). */
export async function listCollectionSets(collectionId: string) {
  return db
    .select({ id: products.id, name: products.name, status: products.status })
    .from(products)
    .where(eq(products.collectionId, collectionId))
    .orderBy(asc(products.sortOrder), asc(products.name))
}

/** The next free edition N° ("04"). */
export async function nextCollectionNumber(): Promise<string> {
  const rows = await db.select({ number: collections.number }).from(collections)
  return nextNumber(rows.map((r) => r.number))
}
