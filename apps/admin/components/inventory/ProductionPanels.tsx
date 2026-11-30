import Link from 'next/link'
import { PatternSwatch } from '@triplen/ui'
import { storeAsset } from '@/lib/store-url'
import type { OrderRow } from '@/app/(studio)/produk/produksi/data'
import type { MaterialRow } from '@/app/(studio)/produk/bahan/data'
import { EmptyState } from '../admin/EmptyState'
import { Panel } from '../admin/Panel'
import { ProgressBar } from '../admin/ProgressBar'
import { cx } from '../admin/cx'
import { formatDateID, formatNumber } from '../admin/format'
import { PoStageBar, PoStagePill } from './PoStageBar'
import { formatQty } from './materials'
import { totalPieces } from './production'

/** The open production orders to the tailors. */
export function ProductionPanel({ orders }: { orders: OrderRow[] }) {
  return (
    <Panel title="Produksi berjalan">
      {orders.length === 0 ? (
        <EmptyState icon="package-alert" title="Tidak ada PO berjalan">
          PO yang dibuat di tab Produksi muncul di sini sampai selesai.
        </EmptyState>
      ) : (
        <ul className="m-0 list-none p-0">
          {orders.map((o) => {
            const meta = [o.tailorName && `Penjahit ${[o.tailorName, o.tailorArea].filter(Boolean).join(', ')}`, o.dueDate && `estimasi selesai ${formatDateID(o.dueDate, 'short')}`].filter(Boolean).join(' · ')
            return (
              <li key={o.id} className="flex flex-col gap-2 border-t border-line py-3.5">
                <div className="flex justify-between gap-2.5">
                  <span>
                    <Link href={`/produk/produksi/${o.number}`} className="font-bold tabular-nums">
                      {o.number}
                    </Link>{' '}
                    · {o.setName} · {formatNumber(totalPieces(o.quantities))} pcs
                  </span>
                  <PoStagePill stage={o.stage} />
                </div>
                <PoStageBar stage={o.stage} />
                {meta && <div className="text-caption text-ink-muted tabular-nums">{meta}</div>}
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

/** Active materials, menipis first. `setFabricM` = the main fabric one set uses at size M, null without recipes. */
export function RawMaterialsPanel({ materials, setFabricM }: { materials: MaterialRow[]; setFabricM: number | null }) {
  const perSet = setFabricM === null ? undefined : `1 set ≈ ${new Intl.NumberFormat('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(setFabricM)} m kain`
  return (
    <Panel title="Bahan baku & trim" subtitle={perSet}>
      {materials.length === 0 ? (
        <EmptyState icon="package-alert" title="Belum ada bahan">
          Tambahkan bahan di tab Bahan.
        </EmptyState>
      ) : (
        <ul className="m-0 list-none p-0">
          {materials.map((m) => (
            <li key={m.id} className="border-t border-line text-body-sm">
              <Link href={`/produk/bahan/${m.id}`} className="grid min-h-11 grid-cols-[28px_1fr_minmax(48px,120px)_70px] items-center gap-3 py-2.5">
                {m.swatch ? <PatternSwatch swatch={storeAsset(m.swatch)} size={24} label={`Contoh kain ${m.name}`} /> : <span aria-hidden="true" />}
                <span>
                  <span className="block font-semibold">{m.name}</span>
                  {m.sets !== null && <span className="block text-caption text-ink-muted">cukup ±{m.sets} set</span>}
                </span>
                {m.level === null ? <span /> : <ProgressBar value={m.level} tone={m.low ? 'danger' : 'plum'} />}
                <span className={cx('text-right font-semibold tabular-nums', m.low && 'text-danger')}>{formatQty(m.onHand, m.unit)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  )
}
