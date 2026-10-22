import type { CartView } from '@triplen/db'
import type { OrderView } from '@/lib/orders'
import type { SummaryLine } from './OrderSummary'

export const bagLines = (bag: CartView): SummaryLine[] =>
  bag.lines.map((l) => ({ key: l.id, name: l.product.name, meta: `${l.variant.size} · ${l.quantity}×`, priceIdr: l.lineTotalIdr, image: l.product.images[0] ?? null }))

export const orderLines = (items: OrderView['items']): SummaryLine[] =>
  items.map((i) => ({ key: i.sku, name: i.productName, meta: `${i.size} · ${i.quantity}×`, priceIdr: i.lineTotalIdr, image: i.image }))

/** Stored as 628… ; the form shows a fixed +62 in front, so it takes the rest. */
export const nationalNumber = (whatsapp: string) => whatsapp.replace(/^62/, '')

/** "81220457781" -> "812 2045 7781" */
export const groupNumber = (national: string) => [national.slice(0, 3), national.slice(3, 7), national.slice(7)].filter(Boolean).join(' ')

/** "628122045 7781" -> "+62 812 2045 7781" */
export const displayWhatsapp = (whatsapp: string) => `+62 ${groupNumber(nationalNumber(whatsapp))}`
