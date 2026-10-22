import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { PartnerForm } from '@/components/inventory/PartnerForm'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'

export const metadata: Metadata = { title: 'Mitra baru' }

export default async function NewPartnerPage() {
  await requireStaff(STOCK_ROLES)

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="mitra" />
      <Link href="/produk/mitra" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua mitra
      </Link>
      <Panel title="Mitra baru" subtitle="Penjahit yang menjahit set kamu, atau pemasok bahan dan trim.">
        <PartnerForm />
      </Panel>
    </>
  )
}
