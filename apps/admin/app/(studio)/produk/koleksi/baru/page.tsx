import type { Metadata } from 'next'
import Link from 'next/link'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { CollectionForm } from '@/components/inventory/CollectionForm'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { nextCollectionNumber } from '../data'

export const metadata: Metadata = { title: 'Koleksi baru' }

export default async function NewCollectionPage() {
  await requireStaff(STOCK_ROLES)
  const defaultNumber = await nextCollectionNumber()

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="koleksi" />
      <Link href="/produk/koleksi" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua koleksi
      </Link>
      <Panel title="Koleksi baru" subtitle="Kumpulan set yang dirilis bersama. Koleksi baru tampil paling atas di toko begitu kamu menjadikannya live.">
        <CollectionForm defaultNumber={defaultNumber} />
      </Panel>
    </>
  )
}
