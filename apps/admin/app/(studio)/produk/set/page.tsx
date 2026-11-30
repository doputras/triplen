import type { Metadata } from 'next'
import Link from 'next/link'
import { Button, formatIDR } from '@triplen/ui'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { Panel } from '@/components/admin/Panel'
import { ProductThumb } from '@/components/admin/ProductThumb'
import { StatusPill } from '@/components/admin/StatusPill'
import { SET_STATUS } from '@/components/inventory/catalog-rules'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { listSets } from './data'

export const metadata: Metadata = { title: 'Set' }

export default async function SetsPage() {
  await requireStaff(STOCK_ROLES)
  const rows = await listSets()
  const active = rows.filter((s) => s.status === 'active').length

  return (
    <>
      <PageHeader
        eyebrow="Gudang Bandung"
        title="Produk &"
        accent="stok"
        actions={
          <Button href="/produk/set/baru" size="sm">
            Tambah set
          </Button>
        }
      />
      <ProdukTabs current="set" />

      <Panel flush title="Set" subtitle={rows.length ? `${active} aktif dari ${rows.length} set. Urutan sama dengan Terbaru di toko.` : undefined}>
        {rows.length === 0 ? (
          <EmptyState icon="products" title="Belum ada set">
            Tambahkan lewat tombol Tambah set. Set baru berstatus draf sampai punya foto dan kamu menjadikannya aktif.
          </EmptyState>
        ) : (
          <DataTable caption="Daftar set" minWidth={640} hoverRows>
            <thead>
              <tr>
                <th scope="col">Set</th>
                <th scope="col">N°</th>
                <th scope="col">Koleksi</th>
                <th scope="col">Status</th>
                <th scope="col" className="text-right">
                  Harga
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id} className={s.status === 'archived' ? 'text-ink-muted [&_a]:text-ink-muted' : undefined}>
                  <td>
                    <div className="flex items-center gap-3">
                      <ProductThumb image={s.images[0]} width={36} />
                      <Link href={`/produk/set/${s.id}`} className="inline-flex min-h-11 items-center font-semibold">
                        {s.name}
                      </Link>
                    </div>
                  </td>
                  <td>{s.number}</td>
                  <td>{s.collectionName ?? '–'}</td>
                  <td>
                    <StatusPill tone={SET_STATUS[s.status].tone} size="sm">
                      {SET_STATUS[s.status].label}
                    </StatusPill>
                  </td>
                  <td className="text-right whitespace-nowrap">{formatIDR(s.priceIdr)}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Panel>
    </>
  )
}
