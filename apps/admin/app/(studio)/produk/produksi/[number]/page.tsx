import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { formatIDR } from '@triplen/ui'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { Panel } from '@/components/admin/Panel'
import { formatDateID, formatNumber } from '@/components/admin/format'
import { formatQty } from '@/components/inventory/materials'
import { PoStageBar, PoStagePill } from '@/components/inventory/PoStageBar'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { ProductionOrderActions } from '@/components/inventory/ProductionOrderActions'
import { materialNeeds, totalPieces } from '@/components/inventory/production'
import { SIZE_ORDER } from '@/components/inventory/stock'
import { PageHeader } from '@/components/shell/PageHeader'
import { FINANCE_ROLES, STOCK_ROLES, hasRole, requireStaff } from '@/lib/auth'
import { getOrder, getRecipeWithStock } from '../data'

type Props = { params: Promise<{ number: string }> }

export const metadata: Metadata = { title: 'Detail PO' }

export default async function OrderPage({ params }: Props) {
  const staff = await requireStaff(STOCK_ROLES)
  const { number } = await params
  const order = await getOrder(number)
  if (!order) notFound()
  const showMoney = hasRole(staff.role, FINANCE_ROLES) // the tailor fee is for the finance roles
  const recipe = await getRecipeWithStock(order.productId)
  const needs = materialNeeds(order.quantities, recipe).map((n) => {
    const m = recipe.find((r) => r.materialId === n.materialId)!
    return { ...n, name: m.name, unit: m.unit, onHand: m.onHand, isMain: recipe.some((r) => r.materialId === n.materialId && r.isMain) }
  })
  const pieces = totalPieces(order.quantities)
  const open = order.stage !== 'done' && order.stage !== 'cancelled'

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="produksi" />
      <Link href="/produk/produksi" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua PO
      </Link>
      <div className="grid grid-cols-1 items-start gap-4 min-[1001px]:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title={order.number} subtitle={`${order.setName} · ${order.tailorName}`} action={<PoStagePill stage={order.stage} />}>
            <div className="flex flex-col gap-4">
              <PoStageBar stage={order.stage} />
              {open && <ProductionOrderActions number={order.number} stage={order.stage as 'fabric' | 'cutting' | 'sewing' | 'qc'} />}
              {order.stage === 'done' && (
                <div className="flex flex-col gap-2">
                  <p className="m-0 text-body-sm text-ink-muted">PO selesai tidak mengubah stok. Setelah barangnya sampai, catat sebagai barang masuk.</p>
                  <Link href={`/produk?p=${order.setSlug}&aksi=restock#sesuaikan`} className="inline-flex min-h-11 items-center self-start font-semibold">
                    Catat barang masuk
                  </Link>
                </div>
              )}
            </div>
          </Panel>
          <Panel flush title="Bahan yang dibutuhkan" subtitle={`untuk ${formatNumber(pieces)} potong`}>
            {needs.length === 0 ? (
              <EmptyState icon="package-alert" title="Set ini belum punya resep">
                Isi bahan per ukuran di halaman set, lalu kebutuhan bahan muncul di sini.
              </EmptyState>
            ) : (
              <DataTable caption={`Kebutuhan bahan ${order.number}`} minWidth={520}>
                <thead>
                  <tr>
                    <th scope="col">Bahan</th>
                    <th scope="col" className="text-right">
                      Dibutuhkan
                    </th>
                    <th scope="col" className="text-right">
                      Di tangan
                    </th>
                    <th scope="col" className="text-right">
                      Kurang
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {needs.map((n) => {
                    const short = n.needed - n.onHand
                    return (
                      <tr key={n.materialId}>
                        <td>
                          <Link href={`/produk/bahan/${n.materialId}`} className="inline-flex min-h-11 items-center font-semibold">
                            {n.name}
                          </Link>
                          {n.isMain && <span className="text-ink-muted"> · kain utama</span>}
                        </td>
                        <td className="text-right tabular-nums">{formatQty(n.needed, n.unit)}</td>
                        <td className="text-right tabular-nums">{formatQty(n.onHand, n.unit)}</td>
                        <td className={short > 0 ? 'text-right font-semibold text-danger tabular-nums' : 'text-right text-ink-muted'}>{short > 0 ? formatQty(Math.round(short * 100) / 100, n.unit) : 'Cukup'}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </DataTable>
            )}
          </Panel>
        </div>
        <Panel title="Rincian">
          <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-body-sm">
            <dt className="text-ink-muted">Set</dt>
            <dd className="m-0 text-right font-semibold">{order.setName}</dd>
            <dt className="text-ink-muted">Penjahit</dt>
            <dd className="m-0 text-right">{order.tailorName}</dd>
            {SIZE_ORDER.filter((s) => order.quantities[s]).map((s) => (
              <div key={s} className="col-span-2 grid grid-cols-subgrid">
                <dt className="text-ink-muted">Ukuran {s}</dt>
                <dd className="m-0 text-right tabular-nums">{order.quantities[s]} potong</dd>
              </div>
            ))}
            <dt className="text-ink-muted">Total</dt>
            <dd className="m-0 text-right font-semibold tabular-nums">{formatNumber(pieces)} potong</dd>
            {showMoney && (
              <>
                <dt className="text-ink-muted">Ongkos jahit</dt>
                <dd className="m-0 text-right tabular-nums">{order.feePerPieceIdr === null ? '–' : `${formatIDR(order.feePerPieceIdr)} / potong`}</dd>
              </>
            )}
            <dt className="text-ink-muted">Target selesai</dt>
            <dd className="m-0 text-right">{order.dueDate ? formatDateID(order.dueDate) : '–'}</dd>
            {order.finishedAt && (
              <>
                <dt className="text-ink-muted">Selesai</dt>
                <dd className="m-0 text-right">{formatDateID(order.finishedAt)}</dd>
              </>
            )}
            <dt className="text-ink-muted">Dibuat</dt>
            <dd className="m-0 text-right">{formatDateID(order.createdAt)}</dd>
          </dl>
          {order.note && <p className="mt-3 mb-0 text-body-sm text-ink-muted">{order.note}</p>}
        </Panel>
      </div>
    </>
  )
}
