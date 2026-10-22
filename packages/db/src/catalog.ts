import { asc, eq } from 'drizzle-orm'
import { db } from './client'
import { productVariants, products, type Product, type Size } from './schema'

export type CatalogVariant = { id: string; size: Size; sku: string; available: number }
export type CatalogProduct = Product & {
  variants: CatalogVariant[]
  available: number
  soldOut: boolean
  lowStock: boolean // drives the "Sisa sedikit" badge
}

// ponytail: fixed threshold; make it per-product if merchandising asks for it.
const LOW_STOCK = 6

type Row = Product & { variants: { id: string; size: Size; sku: string; stock: number; reserved: number }[] }

function toCatalog(p: Row): CatalogProduct {
  const variants = p.variants.map((v) => ({ id: v.id, size: v.size, sku: v.sku, available: Math.max(0, v.stock - v.reserved) }))
  const available = variants.reduce((n, v) => n + v.available, 0)
  return { ...p, variants, available, soldOut: available === 0, lowStock: available > 0 && available <= LOW_STOCK }
}

const variantColumns = { id: true, size: true, sku: true, stock: true, reserved: true } as const

/** Active products in merchandising order ("Terbaru"). Sizes come back S → XXL (enum order). */
export async function listProducts(): Promise<CatalogProduct[]> {
  const rows = await db.query.products.findMany({
    where: eq(products.status, 'active'),
    orderBy: [asc(products.sortOrder)],
    with: { variants: { columns: variantColumns, orderBy: [asc(productVariants.size)] } },
  })
  return rows.map(toCatalog)
}

export async function getProductBySlug(slug: string): Promise<CatalogProduct | null> {
  const row = await db.query.products.findFirst({
    where: eq(products.slug, slug),
    with: { variants: { columns: variantColumns, orderBy: [asc(productVariants.size)] } },
  })
  return row && row.status === 'active' ? toCatalog(row) : null
}
