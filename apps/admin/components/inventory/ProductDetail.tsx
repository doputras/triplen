import Link from 'next/link'
import { formatIDR } from '@triplen/ui'
import { DataTable } from '../admin/DataTable'
import { ProductThumb } from '../admin/ProductThumb'
import { SampleDataLabel } from '../admin/SampleDataLabel'
import { cx } from '../admin/cx'
import { formatDateID } from '../admin/format'
import { StockAdjustForm, type AdjustReason } from './StockAdjustForm'
import { SIZE_ORDER } from './stock'
import type { InventoryProduct, Movement } from '@/app/(studio)/produk/data'

const MOVEMENT_LABEL = { sale: 'Terjual', restock: 'Barang masuk', adjustment: 'Penyesuaian', return: 'Retur' } as const

/** The selected product: held vs ready-to-sell per size, a restock tip, the latest movements and the stock form. */
export function ProductDetail({
  product,
  movements,
  tip,
  canAdjust,
  showMoney,
  adjustReason,
  hrefForRestock,
}: {
  product: InventoryProduct
  movements: Movement[]
  tip: { text: string; sample: boolean } | null
  canAdjust: boolean
  showMoney: boolean
  adjustReason: AdjustReason
  hrefForRestock: string
}) {
  const firstLow = product.variants.find((v) => v.available < 3)
  return (
    <aside aria-label="Detail produk" className="flex min-w-0 flex-col gap-4 rounded-md border border-line bg-linen-raised p-5 min-[1000px]:flex-[1_1_340px]">
      <div className="flex items-center gap-3.5">
        <ProductThumb image={product.image} width={56} />
        <div className="min-w-0 flex-1">
          <div className="eyebrow text-ink-muted">{product.cutLine}</div>
          <div className="serif text-xl leading-[26px] font-[420]">{product.name}</div>
          <div className="text-body-sm text-ink-muted tabular-nums">
            {showMoney && `HPP ${formatIDR(product.avgCostIdr)} · `}jual {formatIDR(product.priceIdr)}
          </div>
        </div>
      </div>

      <DataTable caption={`Stok ${product.name} per ukuran`} variant="plain" minWidth={0}>
        <thead>
          <tr>
            <th scope="col">Ukuran</th>
            <th scope="col" className="text-right">Fisik</th>
            <th scope="col" className="text-right">Ditahan</th>
            <th scope="col" className="text-right">Siap jual</th>
          </tr>
        </thead>
        <tbody>
          {SIZE_ORDER.map((s) => {
            const v = product.variants.find((x) => x.size === s)
            if (!v) return null
            return (
              <tr key={s}>
                <th scope="row" className="font-semibold">{s}</th>
                <td className="text-right">{v.stock}</td>
                <td className="text-right text-ink-muted">{v.reserved}</td>
                <td className="text-right font-bold">{v.available}</td>
              </tr>
            )
          })}
        </tbody>
      </DataTable>

      {tip && (
        <div className="rounded-sm bg-plum-soft p-3.5 text-body-sm">
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="eyebrow text-plum">Saran restock</span>
            {tip.sample && <SampleDataLabel />}
          </div>
          <p className="m-0">{tip.text}</p>
          {canAdjust && (
            <Link href={hrefForRestock} className="mt-2 inline-flex min-h-11 items-center font-semibold">
              Catat barang masuk
            </Link>
          )}
        </div>
      )}

      <div>
        <div className="eyebrow mb-1.5 text-ink-muted">Pergerakan terakhir</div>
        {movements.length === 0 ? (
          <p className="m-0 border-t border-line pt-2 text-body-sm text-ink-muted">Belum ada pergerakan stok untuk produk ini.</p>
        ) : (
          <ol className="m-0 list-none p-0 text-body-sm">
            {movements.map((m) => (
              <li key={m.id} className="flex gap-2.5 border-t border-line py-2">
                <span className={cx('w-10 shrink-0 font-bold tabular-nums', m.delta > 0 && 'text-success')}>{m.delta > 0 ? `+${m.delta}` : `−${Math.abs(m.delta)}`}</span>
                <span className="flex-1">
                  {MOVEMENT_LABEL[m.reason]} · {m.size}
                  {m.orderNumber ? ` · ${m.orderNumber}` : ''}
                  {m.note ? <span className="block text-caption text-ink-muted">{m.note}</span> : null}
                </span>
                <span className="whitespace-nowrap text-ink-muted tabular-nums">{formatDateID(m.createdAt, 'short')}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <section id="sesuaikan" aria-labelledby="adjust-title" className="scroll-mt-20 border-t border-line pt-4">
        <h2 id="adjust-title" className="m-0 mb-3 text-[15px] leading-6 font-semibold">
          Sesuaikan stok
        </h2>
        {canAdjust ? (
          <StockAdjustForm key={`${product.id}-${adjustReason}`} productId={product.id} defaultReason={adjustReason} defaultSize={firstLow?.size} />
        ) : (
          <p className="m-0 text-body-sm text-ink-muted">Perananmu hanya bisa melihat stok. Minta admin atau rekan di gudang untuk mengubahnya.</p>
        )}
      </section>
    </aside>
  )
}
