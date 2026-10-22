import Link from 'next/link'
import { DataTable } from '../admin/DataTable'
import { Panel } from '../admin/Panel'
import { ProductThumb } from '../admin/ProductThumb'
import { SampleDataLabel } from '../admin/SampleDataLabel'
import { cx } from '../admin/cx'
import { formatNumber } from '../admin/format'
import { COVER_WARN_DAYS, RESTOCK_BELOW, SIZE_ORDER, stockCellClass } from './stock'
import type { InventoryProduct } from '@/app/(studio)/produk/data'

export interface StockMatrixProps {
  products: InventoryProduct[]
  selectedSlug: string | undefined
  /** Link for a row: keeps the filter, selects the product. */
  hrefFor: (slug: string) => string
  /** Days of cover per product slug (null = no sales to measure from). */
  cover: Record<string, number | null>
  /** The cover numbers are sample data, not 30-day sales. */
  coverIsSample: boolean
}

/** Products down, sizes across; each cell is the stock ready to sell (on hand minus held for unpaid orders). */
export function StockMatrix({ products, selectedSlug, hrefFor, cover, coverIsSample }: StockMatrixProps) {
  return (
    <Panel flush title="Matriks stok" titleHidden className="min-[1000px]:flex-[999_1_600px]">
      <DataTable caption="Stok siap jual per produk dan ukuran" minWidth={700} hoverRows>
        <thead>
          <tr>
            <th scope="col">Produk</th>
            {SIZE_ORDER.map((s) => (
              <th key={s} scope="col" className="w-[52px] px-1! text-center">
                {s}
              </th>
            ))}
            <th scope="col" className="text-right">
              Total
            </th>
            <th scope="col" className="text-right">
              Cukup untuk
            </th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const selected = p.slug === selectedSlug
            const days = cover[p.slug]
            return (
              <tr key={p.id} className={cx(selected && 'bg-plum-soft!')}>
                <td className="p-0!">
                  <Link href={hrefFor(p.slug)} aria-current={selected ? 'true' : undefined} className="flex items-center gap-2.5 px-4 py-2.5 text-ink no-underline">
                    <ProductThumb image={p.image} />
                    <span>
                      <span className="serif block text-[15px] font-[450]">{p.name}</span>
                      <span className="block text-caption text-ink-muted">{p.sku}</span>
                    </span>
                  </Link>
                </td>
                {SIZE_ORDER.map((s) => {
                  const v = p.variants.find((x) => x.size === s)
                  return (
                    <td key={s} className="px-1! py-1.5! text-center">
                      {v ? (
                        <span title={`Fisik ${v.stock}, ditahan ${v.reserved}`} className={cx('inline-block min-w-9 rounded-xs leading-7 font-semibold', stockCellClass(v.available))}>
                          {v.available}
                        </span>
                      ) : (
                        '–'
                      )}
                    </td>
                  )
                })}
                <td className="text-right font-semibold">{formatNumber(p.available)}</td>
                <td className={cx('text-right', days !== null && days < COVER_WARN_DAYS && 'font-bold text-danger')}>{days === null ? '–' : days > 365 ? '365+ hari' : `${days} hari`}</td>
              </tr>
            )
          })}
        </tbody>
      </DataTable>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-line px-4 py-3 text-caption text-ink-muted">
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded-xs bg-danger-soft" />
          Habis
        </span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-3 rounded-xs bg-gold-soft" />
          Di bawah batas restock ({RESTOCK_BELOW})
        </span>
        <span>Angka = siap jual (fisik dikurangi ditahan). &quot;Cukup untuk&quot; dihitung dari penjualan 30 hari terakhir.</span>
        {coverIsSample && <SampleDataLabel>Cukup untuk: data contoh</SampleDataLabel>}
      </div>
    </Panel>
  )
}
