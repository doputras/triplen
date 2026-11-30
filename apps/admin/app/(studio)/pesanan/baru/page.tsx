import type { Metadata } from 'next'
import Link from 'next/link'
import { db, products } from '@triplen/db'
import { asc, eq } from 'drizzle-orm'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { SIZE_ORDER } from '@/components/inventory/stock'
import { ManualOrderForm, type OrderSet } from '@/components/orders/ManualOrderForm'
import { PageHeader } from '@/components/shell/PageHeader'
import { FULFILMENT_ROLES, requireStaff } from '@/lib/auth'

export const metadata: Metadata = { title: 'Pesanan manual' }

export default async function NewManualOrderPage() {
  await requireStaff(FULFILMENT_ROLES)
  const rows = await db.query.products.findMany({
    where: eq(products.status, 'active'),
    orderBy: [asc(products.name)],
    columns: { id: true, name: true, priceIdr: true },
    with: { variants: { columns: { id: true, size: true, stock: true, reserved: true } } },
  })
  const sets: OrderSet[] = rows.map((p) => ({
    id: p.id,
    name: p.name,
    priceIdr: p.priceIdr,
    variants: p.variants
      .map((v) => ({ id: v.id, size: v.size, available: Math.max(0, v.stock - v.reserved) }))
      .sort((a, b) => SIZE_ORDER.indexOf(a.size as (typeof SIZE_ORDER)[number]) - SIZE_ORDER.indexOf(b.size as (typeof SIZE_ORDER)[number])),
  }))

  return (
    <>
      <Link href="/pesanan" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua pesanan
      </Link>
      <PageHeader eyebrow="Pesanan" title="Pesanan manual" />
      <ManualOrderForm sets={sets} />
    </>
  )
}
