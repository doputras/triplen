import { collections, db, products } from '@triplen/db'
import { asc, eq, sql } from 'drizzle-orm'
import { nextNumber } from '@/components/inventory/catalog-rules'

/** Every set, whatever its status, in store order ("Terbaru" first); archived sets last. No costs here: this list is for every stock role. */
export function listSets() {
  return db
    .select({
      id: products.id,
      number: products.number,
      name: products.name,
      status: products.status,
      priceIdr: products.priceIdr,
      images: products.images,
      collectionName: collections.name,
    })
    .from(products)
    .leftJoin(collections, eq(collections.id, products.collectionId))
    .orderBy(sql`${products.status} = 'archived'`, asc(products.sortOrder), asc(products.name))
}

export type SetRow = Awaited<ReturnType<typeof listSets>>[number]

/** One set with its sizes (S to XXL) and what each holds, for the edit page. */
export function getSet(id: string) {
  return db.query.products.findFirst({
    where: eq(products.id, id),
    with: { variants: { orderBy: (v, { asc }) => [asc(v.size)] } },
  })
}

/** Every collection, draft ones too (a set can be prepared in a collection that is not live yet), in store order. */
export function listCollectionOptions() {
  return db.select({ id: collections.id, name: collections.name, status: collections.status }).from(collections).orderBy(asc(collections.sortOrder), asc(collections.name))
}

/** The next free set N° for the hang tag ("09"). */
export async function nextSetNumber(): Promise<string> {
  const rows = await db.select({ number: products.number }).from(products)
  return nextNumber(rows.map((r) => r.number))
}
