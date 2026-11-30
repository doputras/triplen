import { and, asc, desc, eq, exists, inArray, isNull, or } from 'drizzle-orm'
import { db } from './client'
import { collections, productVariants, products, type Collection, type Product, type Size } from './schema'

export type CatalogVariant = { id: string; size: Size; sku: string; available: number }
export type CatalogProduct = Product & {
  variants: CatalogVariant[]
  available: number
  soldOut: boolean
  lowStock: boolean // drives the "Sisa sedikit" badge
}

// ponytail: fixed threshold; make it per-product if merchandising asks for it.
const LOW_STOCK = 6

type Row = Product & {
  variants: { id: string; size: Size; sku: string; stock: number; reserved: number }[]
  materials: { material: { swatch: string | null } }[]
}

function toCatalog({ materials, ...p }: Row): CatalogProduct {
  const variants = p.variants.map((v) => ({ id: v.id, size: v.size, sku: v.sku, available: Math.max(0, v.stock - v.reserved) }))
  const available = variants.reduce((n, v) => n + v.available, 0)
  // A set shows its main fabric's swatch once it has one; until then its own named swatch.
  const swatch = materials[0]?.material.swatch ?? p.swatch
  return { ...p, swatch, variants, available, soldOut: available === 0, lowStock: available > 0 && available <= LOW_STOCK }
}

const liveCollectionIds = db.select({ id: collections.id }).from(collections).where(eq(collections.status, 'live'))

/** On the store: active, and either in no collection or in a live one (a draft collection is an unlaunched edition). */
export const visible = and(eq(products.status, 'active'), or(isNull(products.collectionId), inArray(products.collectionId, liveCollectionIds)))

/** Visible products in merchandising order ("Terbaru"), optionally one collection's. Sizes come back S → XXL (enum order). */
export async function listProducts({ collectionId }: { collectionId?: string } = {}): Promise<CatalogProduct[]> {
  const rows = await db.query.products.findMany({
    where: collectionId ? and(visible, eq(products.collectionId, collectionId)) : visible,
    orderBy: [asc(products.sortOrder)],
    with: {
      variants: { columns: { id: true, size: true, sku: true, stock: true, reserved: true }, orderBy: [asc(productVariants.size)] },
      materials: { where: (pm, { eq }) => eq(pm.isMain, true), limit: 1, columns: {}, with: { material: { columns: { swatch: true } } } },
    },
  })
  return rows.map(toCatalog)
}

export async function getProductBySlug(slug: string): Promise<CatalogProduct | null> {
  const row = await db.query.products.findFirst({
    where: and(eq(products.slug, slug), visible),
    with: {
      variants: { columns: { id: true, size: true, sku: true, stock: true, reserved: true }, orderBy: [asc(productVariants.size)] },
      materials: { where: (pm, { eq }) => eq(pm.isMain, true), limit: 1, columns: {}, with: { material: { columns: { swatch: true } } } },
    },
  })
  return row ? toCatalog(row) : null
}

/** Live collections that have at least one visible set, newest edition first (sortOrder). */
export async function listLiveCollections(): Promise<Collection[]> {
  return db
    .select()
    .from(collections)
    .where(
      and(
        eq(collections.status, 'live'),
        exists(db.select({ id: products.id }).from(products).where(and(eq(products.collectionId, collections.id), eq(products.status, 'active')))),
      ),
    )
    .orderBy(asc(collections.sortOrder), desc(collections.createdAt))
}

/** A live collection and its visible sets; null when it is a draft, unknown or empty. */
export async function getCollectionBySlug(slug: string): Promise<{ collection: Collection; products: CatalogProduct[] } | null> {
  const [collection] = await db
    .select()
    .from(collections)
    .where(and(eq(collections.slug, slug), eq(collections.status, 'live')))
  if (!collection) return null
  const list = await listProducts({ collectionId: collection.id })
  return list.length ? { collection, products: list } : null
}
