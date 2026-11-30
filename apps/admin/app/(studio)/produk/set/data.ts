import { collections, db, materials, productMaterials, products } from '@triplen/db'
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

/** The set's recipe, one row per material with its quantity per size (as the plain numbers stored), and which row is the kain utama. */
export async function getRecipe(productId: string) {
  const rows = await db
    .select({ materialId: productMaterials.materialId, size: productMaterials.size, quantity: productMaterials.quantity, isMain: productMaterials.isMain })
    .from(productMaterials)
    .where(eq(productMaterials.productId, productId))
  const byMaterial = new Map<string, Record<string, string>>()
  for (const r of rows) byMaterial.set(r.materialId, { ...byMaterial.get(r.materialId), [r.size]: String(r.quantity).replace('.', ',') })
  return { rows: [...byMaterial].map(([materialId, quantities]) => ({ materialId, quantities })), mainId: rows.find((r) => r.isMain)?.materialId ?? null }
}

/** Every material the recipe editor can list: the active ones, and inactive ones so a recipe that still has them can show them. */
export function listMaterialOptions() {
  return db.select({ id: materials.id, name: materials.name, kind: materials.kind, unit: materials.unit, active: materials.active }).from(materials).orderBy(asc(materials.name))
}
