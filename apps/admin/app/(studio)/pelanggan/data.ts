import { customers, db, orders, paymentLabel } from '@triplen/db'
import { formatIDR } from '@triplen/ui'
import { desc, eq, inArray, sql } from 'drizzle-orm'
import { formatDateID, formatIDRShort, formatNumber, startOfMonthWIB } from '@/components/admin/format'
import { daysBetween, lastLabel, segmentOf, SEGMENT_TABS, type CustomerView, type TabKey } from '@/components/crm/segments'
import { STATUS_PILL } from '@/components/orders/status'
import { SAMPLE_COUNTS, SAMPLE_CUSTOMERS, SAMPLE_KPIS } from './sample-data'

/** Statuses whose money has come in: what counts towards orders and LTV. */
const PAID = ['paid', 'packed', 'shipped', 'delivered'] as const
// ponytail: loads the newest 500 customers and works out segments, counts and KPIs in memory. Move the aggregates
// to SQL (and search + paging server-side) when the base outgrows that.
const LIMIT = 500
const TIMELINE_MAX = 6

export interface CrmData {
  /** True = the design's sample customers (the customers table is empty). */
  sample: boolean
  customers: CustomerView[]
  counts: Record<TabKey, number>
  kpis: typeof SAMPLE_KPIS
}

const monthYear = (d: Date) => new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', month: 'short', year: 'numeric' }).format(d)

/** The customers table with their paid orders; the design's sample data while the table is empty. */
export async function loadCrm(): Promise<CrmData> {
  const paid = inArray(orders.status, [...PAID])
  const lastPaid = sql<Date | string | null>`max(${orders.paidAt}) filter (where ${paid})`
  const rows = await db
    .select({
      id: customers.id,
      name: customers.name,
      whatsapp: customers.whatsapp,
      city: customers.city,
      notes: customers.notes,
      createdAt: customers.createdAt,
      orders: sql<number>`(count(${orders.id}) filter (where ${paid}))::int`,
      ltv: sql<number>`coalesce(sum(${orders.totalIdr}) filter (where ${paid}), 0)::float8`,
      last: lastPaid,
      gift: sql<boolean>`coalesce(bool_or(${orders.giftWrap}) filter (where ${paid}), false)`,
    })
    .from(customers)
    .leftJoin(orders, eq(orders.customerId, customers.id))
    .groupBy(customers.id)
    .orderBy(sql`${lastPaid} desc nulls last`, desc(customers.createdAt))
    .limit(LIMIT)

  if (rows.length === 0) return { sample: true, customers: SAMPLE_CUSTOMERS, counts: SAMPLE_COUNTS, kpis: SAMPLE_KPIS }

  const orderRows = await db.query.orders.findMany({
    where: inArray(orders.customerId, rows.map((r) => r.id)),
    orderBy: (o, { desc }) => [desc(o.createdAt)],
    columns: { customerId: true, number: true, status: true, totalIdr: true, paymentMethod: true, paidAt: true, createdAt: true },
    with: { items: { columns: { productName: true, size: true } } },
  })
  const byCustomer = Map.groupBy(orderRows, (o) => o.customerId)
  const now = new Date()

  const views = rows.map((r): CustomerView => {
    const theirs = byCustomer.get(r.id) ?? []
    const bought = theirs.filter((o) => (PAID as readonly string[]).includes(o.status))
    const days = r.last ? daysBetween(new Date(r.last), now) : null
    const sizes = Map.groupBy(
      bought.flatMap((o) => o.items.map((i) => i.size)),
      (s) => s,
    )
    const topSize = [...sizes].sort((a, b) => b[1].length - a[1].length)[0]?.[0]
    const lastProduct = bought[0]?.items[0]?.productName
    return {
      id: r.id,
      name: r.name,
      city: r.city ?? '',
      phone: r.whatsapp,
      segment: segmentOf({ orders: r.orders, ltvIdr: r.ltv, daysSinceLast: days, gift: r.gift }),
      tags: [...(topSize ? [`Ukuran ${topSize}`] : []), ...(r.gift ? ['Pembeli kado'] : [])],
      orders: r.orders,
      ltvIdr: r.ltv,
      last: lastLabel(days),
      since: monthYear(r.createdAt),
      preference: [topSize && `Ukuran ${topSize} paling sering.`, lastProduct && `Terakhir membeli ${lastProduct}.`].filter(Boolean).join(' '),
      note: r.notes ?? '',
      timeline: theirs.slice(0, TIMELINE_MAX).map((o) =>
        (PAID as readonly string[]).includes(o.status)
          ? { text: `Bayar ${paymentLabel(o.paymentMethod)} ${formatIDR(o.totalIdr)} · ${o.number}`, when: formatDateID(o.paidAt ?? o.createdAt, 'short'), tone: 'success' as const }
          : { text: `Pesanan ${o.number} · ${STATUS_PILL[o.status].label}`, when: formatDateID(o.createdAt, 'short'), tone: 'muted' as const },
      ),
    }
  })

  const counts = Object.fromEntries(SEGMENT_TABS.map((t) => [t.key, t.segment ? views.filter((v) => v.segment === t.segment).length : views.length])) as Record<TabKey, number>
  const buyers = views.filter((v) => v.orders > 0)
  const monthStart = startOfMonthWIB(now)
  const kpis = {
    total: formatNumber(views.length),
    totalSub: `${rows.filter((r) => r.createdAt >= monthStart).length} baru bulan ini`,
    repeat: `${buyers.length ? Math.round((buyers.filter((v) => v.orders >= 2).length / buyers.length) * 100) : 0}%`,
    ltv: formatIDRShort(buyers.length ? buyers.reduce((n, v) => n + v.ltvIdr, 0) / buyers.length : 0),
    ltvSub: 'rata-rata pelanggan yang pernah beli',
    risk: String(counts.berisiko),
  }
  return { sample: false, customers: views, counts, kpis }
}
