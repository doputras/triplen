import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { SetForm } from '@/components/inventory/SetForm'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { listCollectionOptions, nextSetNumber } from '../data'

export const metadata: Metadata = { title: 'Set baru' }

export default async function NewSetPage() {
  await requireStaff(STOCK_ROLES)
  const [collections, defaultNumber] = await Promise.all([listCollectionOptions(), nextSetNumber()])

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="set" />
      <Link href="/produk/set" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua set
      </Link>
      <Panel title="Set baru" subtitle="Satu set per motif dan potongan. Setiap ukuran yang kamu centang dibuat dengan stok 0.">
        <SetForm collections={collections} defaultNumber={defaultNumber} />
      </Panel>
    </>
  )
}
