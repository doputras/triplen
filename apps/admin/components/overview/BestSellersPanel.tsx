import Link from 'next/link'
import { DataTable } from '../admin/DataTable'
import { Panel } from '../admin/Panel'
import { ProductThumb } from '../admin/ProductThumb'
import { formatIDRShort, formatNumber } from '../admin/format'
import { stockCellClass } from '../inventory/stock'
import type { BestSeller } from '@/app/(studio)/data'

/** Real: units sold this month, revenue and margin from paid orders (only when `showMoney`), and the stock ready to sell per size. */
export function BestSellersPanel({ rows, anySales, showMoney }: { rows: BestSeller[]; anySales: boolean; showMoney: boolean }) {
  return (
    <Panel
      title="Produk terlaris bulan ini"
      subtitle={anySales ? undefined : 'Belum ada penjualan bulan ini, jadi urutannya mengikuti katalog.'}
      action={
        <Link href="/produk" className="text-body-sm font-semibold">
          Kelola stok
        </Link>
      }
    >
      <DataTable caption="Produk terlaris bulan ini dengan stok per ukuran" variant="plain" minWidth={720}>
        <thead>
          <tr>
            <th scope="col">Produk</th>
            <th scope="col">SKU</th>
            <th scope="col" className="text-right">
              Terjual
            </th>
            {showMoney && (
              <>
                <th scope="col" className="text-right">
                  Pendapatan
                </th>
                <th scope="col" className="text-right">
                  Margin
                </th>
              </>
            )}
            <th scope="col" className="w-[200px]">
              Stok per ukuran
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((b) => (
            <tr key={b.id}>
              <td>
                <div className="flex items-center gap-2.5">
                  <ProductThumb image={b.image} />
                  <span className="serif text-[15px] font-[450]">{b.name}</span>
                </div>
              </td>
              <td className="text-ink-muted">{b.sku}</td>
              <td className="text-right font-semibold">{formatNumber(b.sold)}</td>
              {showMoney && (
                <>
                  <td className="text-right">{b.revenueIdr > 0 ? formatIDRShort(b.revenueIdr) : 'Rp 0'}</td>
                  <td className="text-right">{b.marginPct === null ? '–' : `${b.marginPct}%`}</td>
                </>
              )}
              <td>
                <div className="flex gap-1">
                  {b.stock.map((s) => (
                    <span key={s.size} className={`flex-1 rounded-xs text-center text-[11px] leading-[22px] font-semibold ${stockCellClass(s.available, 'danger')}`}>
                      <span className="sr-only">{s.size}: </span>
                      {s.available}
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </DataTable>
      <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted">
        <span>Angka = stok siap jual per ukuran, S sampai XXL.</span>
        <span className="flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2.5 rounded-xs bg-danger-soft" />
          Habis atau di bawah 3
        </span>
      </div>
    </Panel>
  )
}
