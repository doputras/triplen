import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { MaterialForm } from '@/components/inventory/MaterialForm'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { listSupplierOptions } from '../data'

export const metadata: Metadata = { title: 'Bahan baru' }

export default async function NewMaterialPage() {
  await requireStaff(STOCK_ROLES)
  const suppliers = await listSupplierOptions()

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="bahan" />
      <Link href="/produk/bahan" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua bahan
      </Link>
      <Panel title="Bahan baru" subtitle="Kain, trim atau aksesori yang dipakai di resep set. Stok mulai dari 0 dan dicatat lewat halaman bahan setelah ini disimpan.">
        <MaterialForm suppliers={suppliers} />
      </Panel>
    </>
  )
}
