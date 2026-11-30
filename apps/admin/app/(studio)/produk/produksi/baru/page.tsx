import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { ProductionOrderForm } from '@/components/inventory/ProductionOrderForm'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { listSetOptions, listTailorOptions } from '../data'

export const metadata: Metadata = { title: 'PO baru' }

export default async function NewOrderPage() {
  await requireStaff(STOCK_ROLES)
  const [sets, tailors] = await Promise.all([listSetOptions(), listTailorOptions()])

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="produksi" />
      <Link href="/produk/produksi" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua PO
      </Link>
      <Panel title="PO baru" subtitle="Tugaskan satu set ke penjahit. Nomor PO dibuat otomatis.">
        <ProductionOrderForm sets={sets} tailors={tailors} />
      </Panel>
    </>
  )
}
