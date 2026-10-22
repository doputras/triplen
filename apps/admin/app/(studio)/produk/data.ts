import { db, orders, productVariants, stockMovements } from '@triplen/db'
import { and, desc, eq, gte, sql } from 'drizzle-orm'
import type { SizeCode } from '@/components/inventory/stock'

export interface InventoryVariant {
  id: string
  size: SizeCode
  sku: string
  stock: number
  reserved: number
  available: number
  unitCostIdr: number
  /** Units sold in the last 30 days. */
  sold30: number
}

export interface InventoryProduct {
  id: string
  slug: string
  name: string
  cutLine: string
  priceIdr: number
  image: string | null
  /** The SKU without its size: TN-SKYG-SSSL. */
  sku: string
  variants: InventoryVariant[]
  stock: number
  reserved: number
  available: number
  sold30: number
  /** Stock-weighted average unit cost. */
  avgCostIdr: number
}

/** Active products with their five sizes, and what each size sold in the last 30 days. `hasSales` = any sale at all in that window. */
export async function getInventory(): Promise<{ products: InventoryProduct[]; hasSales: boolean }> {
  const since = new Date(Date.now() - 30 * 86_400_000)
  const catalog = await db.query.products.findMany({
    where: (p, { eq }) => eq(p.status, 'active'),
    orderBy: (p, { asc }) => [asc(p.sortOrder)],
    with: { variants: { orderBy: (v, { asc }) => [asc(v.size)] } },
  })
  // Sale movements are negative; a cancelled paid order writes them back positive, so the sum nets out.
  const sales = await db
    .select({ variantId: stockMovements.variantId, sold: sql<number>`greatest(-sum(${stockMovements.delta}), 0)::float8` })
    .from(stockMovements)
    .where(and(eq(stockMovements.reason, 'sale'), gte(stockMovements.createdAt, since)))
    .groupBy(stockMovements.variantId)
  const soldBy = new Map(sales.map((s) => [s.variantId, s.sold]))

  const products = catalog.map((p): InventoryProduct => {
    const variants = p.variants.map((v) => ({
      id: v.id,
      size: v.size as SizeCode,
      sku: v.sku,
      stock: v.stock,
      reserved: v.reserved,
      available: Math.max(0, v.stock - v.reserved),
      unitCostIdr: v.unitCostIdr,
      sold30: soldBy.get(v.id) ?? 0,
    }))
    const stock = variants.reduce((n, v) => n + v.stock, 0)
    return {
      id: p.id,
      slug: p.slug,
      name: p.name,
      cutLine: p.cutLine,
      priceIdr: p.priceIdr,
      image: p.images[0] ?? null,
      sku: (variants[0]?.sku ?? '').replace(/-[A-Z]+$/, ''),
      variants,
      stock,
      reserved: variants.reduce((n, v) => n + v.reserved, 0),
      available: variants.reduce((n, v) => n + v.available, 0),
      sold30: variants.reduce((n, v) => n + v.sold30, 0),
      avgCostIdr: stock > 0 ? Math.round(variants.reduce((n, v) => n + v.stock * v.unitCostIdr, 0) / stock) : (variants[0]?.unitCostIdr ?? 0),
    }
  })
  return { products, hasSales: sales.some((s) => s.sold > 0) }
}

/** The latest stock movements of one product, newest first, with the order number for sales. */
export async function getMovements(productId: string, limit = 6) {
  return db
    .select({
      id: stockMovements.id,
      delta: stockMovements.delta,
      reason: stockMovements.reason,
      note: stockMovements.note,
      createdAt: stockMovements.createdAt,
      size: productVariants.size,
      orderNumber: orders.number,
    })
    .from(stockMovements)
    .innerJoin(productVariants, eq(productVariants.id, stockMovements.variantId))
    .leftJoin(orders, eq(orders.id, stockMovements.orderId))
    .where(eq(productVariants.productId, productId))
    .orderBy(desc(stockMovements.createdAt))
    .limit(limit)
}
export type Movement = Awaited<ReturnType<typeof getMovements>>[number]

