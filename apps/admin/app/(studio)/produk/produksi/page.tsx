import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@triplen/ui'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { Panel } from '@/components/admin/Panel'
import { formatDateID, formatNumber } from '@/components/admin/format'
import { PoStageBar, PoStagePill } from '@/components/inventory/PoStageBar'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { totalPieces } from '@/components/inventory/production'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { listOrders } from './data'

export const metadata: Metadata = { title: 'Produksi' }

export default async function ProductionPage() {
  await requireStaff(STOCK_ROLES)
  const orders = await listOrders()
  const open = orders.filter((o) => o.stage !== 'done' && o.stage !== 'cancelled').length

  return (
    <>
      <PageHeader
        eyebrow="Gudang Bandung"
        title="Produk &"
        accent="stok"
        actions={
          <Button href="/produk/produksi/baru" size="sm">
            Buat PO
          </Button>
        }
      />
      <ProdukTabs current="produksi" />
      <Panel flush title="Order produksi" subtitle={orders.length ? `${open} PO berjalan` : undefined}>
        {orders.length === 0 ? (
          <EmptyState icon="package-alert" title="Belum ada PO">
            Buat PO untuk menugaskan satu set ke penjahit lewat tombol Buat PO.
          </EmptyState>
        ) : (
          <DataTable caption="Daftar order produksi" minWidth={760} hoverRows>
            <thead>
              <tr>
                <th scope="col">PO</th>
                <th scope="col">Set</th>
                <th scope="col">Penjahit</th>
                <th scope="col" className="text-right">
                  Potong
                </th>
                <th scope="col">Tahap</th>
                <th scope="col">Target</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className={o.stage === 'done' || o.stage === 'cancelled' ? 'text-ink-muted [&_a]:text-ink-muted' : undefined}>
                  <td>
                    <Link href={`/produk/produksi/${o.number}`} className="inline-flex min-h-11 items-center font-semibold tabular-nums">
                      {o.number}
                    </Link>
                  </td>
                  <td>{o.setName}</td>
                  <td>{o.tailorName}</td>
                  <td className="text-right tabular-nums">{formatNumber(totalPieces(o.quantities))}</td>
                  <td>
                    <PoStageBar stage={o.stage} />
                  </td>
                  <td className="whitespace-nowrap">{o.dueDate ? formatDateID(o.dueDate) : '–'}</td>
                  <td>
                    <PoStagePill stage={o.stage} />
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Panel>
    </>
  )
}
