import { db, newestAttemptFirst, orders, type OrderStatus } from '@triplen/db'
import { and, count, eq, ilike, inArray, or } from 'drizzle-orm'
import { ORDER_TABS } from '@/components/orders/status'

export const PAGE_SIZE = 25

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&')

/** Orders for one filter tab, newest first. `q` matches the order number, the name and the WhatsApp number (08… or 628…). */
export async function listOrders({ statuses, q, page }: { statuses: OrderStatus[] | null; q: string; page: number }) {
  const digits = q.replace(/\D/g, '')
  const phone = digits.length >= 5 ? (digits.startsWith('0') ? `62${digits.slice(1)}` : digits) : null
  const like = `%${escapeLike(q)}%`
  const where = and(
    statuses ? inArray(orders.status, statuses) : undefined,
    q ? or(ilike(orders.number, like), ilike(orders.contactName, like), phone ? ilike(orders.whatsapp, `%${escapeLike(phone)}%`) : undefined) : undefined,
  )
  const [rows, [{ total }]] = await Promise.all([
    db.query.orders.findMany({
      where,
      orderBy: (o, { desc }) => [desc(o.createdAt)],
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      with: { items: { columns: { quantity: true } }, payments: { columns: { details: true } } },
    }),
    db.select({ total: count() }).from(orders).where(where),
  ])
  return { rows, total }
}
export type OrderRow = Awaited<ReturnType<typeof listOrders>>['rows'][number]

/** How many orders each filter tab holds (keys match ORDER_TABS). */
export async function tabCounts(): Promise<Record<string, number>> {
  const rows = await db.select({ status: orders.status, n: count() }).from(orders).groupBy(orders.status)
  const byStatus = new Map<OrderStatus, number>(rows.map((r) => [r.status, r.n]))
  return Object.fromEntries(
    ORDER_TABS.map((t) => [t.key, t.statuses ? t.statuses.reduce((n, s) => n + (byStatus.get(s) ?? 0), 0) : rows.reduce((n, r) => n + r.n, 0)]),
  )
}

export async function getOrder(number: string) {
  const order = await db.query.orders.findFirst({
    where: eq(orders.number, number),
    with: {
      items: { orderBy: (i, { asc }) => [asc(i.productName), asc(i.size)] },
      payments: { orderBy: (p) => newestAttemptFirst(p) },
    },
  })
  return order ?? null
}
export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getOrder>>>
