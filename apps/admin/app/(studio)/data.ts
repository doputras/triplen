import { db, orders, orderItems, productVariants, type OrderStatus } from '@triplen/db'
import { and, count, eq, gte, inArray, sql } from 'drizzle-orm'
import { startOfMonthWIB } from '@/components/admin/format'
import { RESTOCK_BELOW } from '@/components/inventory/stock'
import type { NavBadges } from '@/components/shell/nav'

/** Pills on the nav: orders waiting to be packed, SKUs under the restock limit. */
export async function navBadges(): Promise<NavBadges> {
  const [[paid], [low]] = await Promise.all([
    db.select({ n: count() }).from(orders).where(eq(orders.status, 'paid')),
    db.select({ n: count() }).from(productVariants).where(sql`${productVariants.stock} - ${productVariants.reserved} < ${RESTOCK_BELOW}`),
  ])
  return { orders: paid.n, products: low.n }
}

export type PipelineCounts = Partial<Record<OrderStatus, number>>

/** Orders per status, right now. */
export async function pipelineCounts(): Promise<PipelineCounts> {
  const rows = await db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status)
  return Object.fromEntries(rows.map((r) => [r.status, r.n]))
}

/** The newest orders with the photo of their first item. */
export async function recentOrders(limit = 5) {
  return db.query.orders.findMany({
    orderBy: (o, { desc }) => [desc(o.createdAt)],
    limit,
    with: {
      items: {
        columns: { id: true, productName: true, quantity: true },
        with: { variant: { columns: { id: true }, with: { product: { columns: { images: true } } } } },
      },
    },
  })
}
export type RecentOrder = Awaited<ReturnType<typeof recentOrders>>[number]

export type BestSeller = {
  id: string
  name: string
  sku: string
  image: string | null
  sold: number
  revenueIdr: number
  marginPct: number | null
  stock: { size: string; available: number }[]
}

/** Products ranked by units sold since the 1st of this month (paid orders only), with stock ready to sell per size. */
export async function bestSellers(limit = 4): Promise<{ rows: BestSeller[]; anySales: boolean }> {
  const [sales, catalog] = await Promise.all([
    db
      .select({
        name: orderItems.productName,
        units: sql<number>`coalesce(sum(${orderItems.quantity}), 0)::float8`,
        revenue: sql<number>`coalesce(sum(${orderItems.quantity} * ${orderItems.unitPriceIdr}), 0)::float8`,
        cost: sql<number>`coalesce(sum(${orderItems.quantity} * ${orderItems.unitCostIdr}), 0)::float8`,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(inArray(orders.status, ['paid', 'packed', 'shipped', 'delivered']), gte(orders.paidAt, startOfMonthWIB())))
      .groupBy(orderItems.productName),
    db.query.products.findMany({
      where: (p, { eq }) => eq(p.status, 'active'),
      orderBy: (p, { asc }) => [asc(p.sortOrder)],
      with: { variants: { columns: { size: true, sku: true, stock: true, reserved: true }, orderBy: (v, { asc }) => [asc(v.size)] } },
    }),
  ])
  const byName = new Map(sales.map((s) => [s.name, s]))
  const rows = catalog
    .map((p, order) => {
      const s = byName.get(p.name)
      const revenueIdr = s?.revenue ?? 0
      return {
        order,
        row: {
          id: p.id,
          name: p.name,
          sku: (p.variants[0]?.sku ?? '').replace(/-[A-Z]+$/, ''),
          image: p.images[0] ?? null,
          sold: s?.units ?? 0,
          revenueIdr,
          marginPct: s && revenueIdr > 0 ? Math.round(((revenueIdr - s.cost) / revenueIdr) * 100) : null,
          stock: p.variants.map((v) => ({ size: v.size, available: Math.max(0, v.stock - v.reserved) })),
        } satisfies BestSeller,
      }
    })
    .sort((a, b) => b.row.sold - a.row.sold || a.order - b.order)
    .slice(0, limit)
    .map((r) => r.row)
  return { rows, anySales: sales.length > 0 }
}
