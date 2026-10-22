import Image from 'next/image'
import { formatIDR } from '@triplen/ui'

export type SummaryLine = { key: string; name: string; meta: string; priceIdr: number; image: string | null }
export type SummaryRow = { label: string; value: string; tone?: 'discount' }

type Money = {
  count: number
  subtotalIdr: number
  discountIdr: number
  voucherCode: string | null
  giftWrap: boolean
  shippingLabel: string
  shippingIdr: number
  serviceFee?: boolean // the payment step lists "Biaya layanan: Gratis"
}

/** The rows both the bag-based checkout and the order-based pages show, in the designs' order. */
export function summaryRows(m: Money): SummaryRow[] {
  return [
    { label: `Subtotal · ${m.count} barang`, value: formatIDR(m.subtotalIdr) },
    ...(m.discountIdr > 0 ? [{ label: m.voucherCode ? `Voucher ${m.voucherCode}` : 'Diskon', value: `- ${formatIDR(m.discountIdr)}`, tone: 'discount' as const }] : []),
    ...(m.giftWrap ? [{ label: 'Bungkus hadiah', value: 'Gratis' }] : []),
    { label: m.shippingLabel, value: formatIDR(m.shippingIdr) },
    ...(m.serviceFee ? [{ label: 'Biaya layanan', value: 'Gratis' }] : []),
  ]
}

/** Photo, name, size and price per line. `className` decides where it shows (the summary hides it on phones). */
export function ItemList({ lines, className = 'flex' }: { lines: SummaryLine[]; className?: string }) {
  return (
    <ul className={`m-0 list-none flex-col gap-3.5 p-0 text-label ${className}`}>
      {lines.map((l) => (
        <li key={l.key} className="flex items-center gap-3.5">
          <span className="relative block h-[70px] w-14 shrink-0 overflow-hidden rounded-sm bg-oat">
            {l.image && <Image src={l.image} alt="" fill sizes="56px" className="object-cover" style={{ objectPosition: '50% 10%' }} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="serif block font-[450]">{l.name}</span>
            <span className="block text-body-sm text-ink-muted">{l.meta}</span>
          </span>
          <span className="font-semibold tabular-nums">{formatIDR(l.priceIdr)}</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * Items and totals. On small screens only the totals show (the designs keep items behind a toggle or
 * leave them out); from `lg` the items list and a heading join them.
 */
export function OrderSummary({ lines, rows, totalLabel, totalIdr }: { lines: SummaryLine[]; rows: SummaryRow[]; totalLabel: string; totalIdr: number }) {
  return (
    <div className="flex flex-col gap-4 text-label">
      <h2 className="serif m-0 text-[22px] leading-7 font-[420] max-lg:sr-only">Ringkasan</h2>
      <ItemList lines={lines} className="hidden lg:flex" />
      <hr className="m-0 hidden border-0 border-t border-line lg:block" />
      <dl className="m-0 flex flex-col gap-2">
        {rows.map((r) => (
          <div key={r.label} className={`flex justify-between gap-3 ${r.tone === 'discount' ? 'text-success' : ''}`}>
            <dt>{r.label}</dt>
            <dd className="m-0 tabular-nums">{r.value}</dd>
          </div>
        ))}
      </dl>
      <hr className="m-0 border-0 border-t border-line" />
      <div className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{totalLabel}</span>
        <span className="text-[18px] font-semibold tabular-nums lg:text-[24px]">{formatIDR(totalIdr)}</span>
      </div>
    </div>
  )
}
