import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@triplen/ui'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { Panel } from '@/components/admin/Panel'
import { StatusPill } from '@/components/admin/StatusPill'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { listCollections } from './data'

export const metadata: Metadata = { title: 'Koleksi' }

export default async function CollectionsPage() {
  await requireStaff(STOCK_ROLES)
  const rows = await listCollections()
  const live = rows.filter((c) => c.status === 'live').length

  return (
    <>
      <PageHeader
        eyebrow="Gudang Bandung"
        title="Produk &"
        accent="stok"
        actions={
          <Button href="/produk/koleksi/baru" size="sm">
            Tambah koleksi
          </Button>
        }
      />
      <ProdukTabs current="koleksi" />

      <Panel flush title="Koleksi" subtitle={rows.length ? `${live} live, ${rows.length - live} draf. Urutan kecil tampil paling atas di toko.` : undefined}>
        {rows.length === 0 ? (
          <EmptyState icon="products" title="Belum ada koleksi">
            Tambahkan lewat tombol Tambah koleksi. Koleksi baru berstatus draf sampai kamu menjadikannya live.
          </EmptyState>
        ) : (
          <DataTable caption="Daftar koleksi" minWidth={320} hoverRows>
            <thead>
              <tr>
                <th scope="col">Nama</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-right">
                  Set
                </th>
                <th scope="col" className="text-right">
                  Urutan
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Link href={`/produk/koleksi/${c.id}`} className="inline-flex min-h-11 items-center font-semibold">
                      {c.name}
                    </Link>
                    <div className="text-ink-muted">N° {c.number}</div>
                  </td>
                  <td>{c.status === 'live' ? <StatusPill tone="success">Live</StatusPill> : <StatusPill>Draf</StatusPill>}</td>
                  <td className="text-right">{c.setCount}</td>
                  <td className="text-right">{c.sortOrder}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Panel>
    </>
  )
}
