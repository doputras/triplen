import type { OrderChannel, OrderStatus } from '@triplen/db'
import { paymentLabel } from '@triplen/db/payment-methods'
import { COURIERS } from '@triplen/db/shipping'
import type { AdminIconName } from '../admin/AdminIcon'
import { formatPhone } from '../admin/format'
import type { PillTone } from '../admin/StatusPill'

export const STATUS_PILL: Record<OrderStatus, { label: string; tone: PillTone; icon: AdminIconName }> = {
  pending_payment: { label: 'Menunggu bayar', tone: 'warning', icon: 'clock' },
  paid: { label: 'Perlu dikemas', tone: 'plum', icon: 'orders' },
  packed: { label: 'Dikemas', tone: 'neutral', icon: 'products' },
  shipped: { label: 'Dikirim', tone: 'neutral', icon: 'truck' },
  delivered: { label: 'Selesai', tone: 'success', icon: 'check' },
  expired: { label: 'Kedaluwarsa', tone: 'danger', icon: 'close' },
  cancelled: { label: 'Dibatalkan', tone: 'danger', icon: 'close' },
  refunded: { label: 'Dana dikembalikan', tone: 'neutral', icon: 'receipt' },
}

/** The filter tabs on /pesanan. `statuses: null` = everything. */
export const ORDER_TABS: { key: string; label: string; statuses: OrderStatus[] | null }[] = [
  { key: 'semua', label: 'Semua', statuses: null },
  { key: 'dikemas', label: 'Perlu dikemas', statuses: ['paid'] },
  { key: 'menunggu', label: 'Menunggu bayar', statuses: ['pending_payment'] },
  { key: 'siap', label: 'Dikemas', statuses: ['packed'] },
  { key: 'dikirim', label: 'Dikirim', statuses: ['shipped'] },
  { key: 'selesai', label: 'Selesai', statuses: ['delivered'] },
  { key: 'batal', label: 'Batal', statuses: ['expired', 'cancelled'] },
]

/** The only forward moves staff can make: paid, then packed, then shipped, then delivered. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = { paid: 'packed', packed: 'shipped', shipped: 'delivered' }

/** A payment was reversed after the order was packed or shipped: a person has to decide what happens to the parcel. */
export const needsReview = (payments: { details: Record<string, unknown> | null }[]) => payments.some((p) => p.details?.needsReview === true)

export const COURIER_LABEL: Record<string, string> = { gosend: 'GoSend', ...COURIERS }

/** "JNE REG"; a service that already names its courier ("JNE Reguler") or a typed-in courier ("other") prints alone. */
export function shippingLine(courier: string, service: string): string {
  if (courier === 'other') return service
  const label = COURIER_LABEL[courier] ?? courier.toUpperCase()
  return service.toLowerCase().startsWith(label.toLowerCase()) ? service : `${label} ${service}`
}

const SHIPPABLE: OrderStatus[] = ['paid', 'packed', 'shipped', 'delivered']

/** A label prints once there is something to ship: paid onwards, or a staff-entered order still unpaid (COD ships first). */
export const canPrintLabel = (o: { status: OrderStatus; channel: OrderChannel }) =>
  SHIPPABLE.includes(o.status) || (o.status === 'pending_payment' && o.channel !== 'website')

export const CHANNEL_LABEL: Record<OrderChannel, string> = {
  website: 'Website',
  whatsapp: 'WhatsApp',
  instagram: 'Instagram',
  shopee: 'Shopee',
  tokopedia: 'Tokopedia',
  offline: 'Offline',
}

const MANUAL_PAYMENT_LABEL: Record<string, string> = { transfer: 'Transfer bank', cash: 'Tunai', cod: 'COD', marketplace: 'Marketplace' }

/** Midtrans methods keep the store's names; the methods staff pick on a manual order are named here. */
export const orderPaymentLabel = (method: string) => MANUAL_PAYMENT_LABEL[method] ?? paymentLabel(method)

/** A masked marketplace number ("******47") prints as typed; a real one as 08xx-xxxx-xxxx. */
export const phoneText = (whatsapp: string) => (/^\d+$/.test(whatsapp) ? formatPhone(whatsapp) : whatsapp)

/** Orders staff entered by hand: they are paid and cancelled from the studio, not by the payment gateway. */
export const isManual = (o: { channel: OrderChannel }) => o.channel !== 'website'
