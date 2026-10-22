import 'server-only'
import { timingSafeEqual } from 'node:crypto'
import { canChangePaymentMethod, getOrderByNumber, type Order, type OrderDetail, type OrderStatus, type Payment, type PaymentStatus, type Size } from '@triplen/db'

// Loaders for the order pages (/bayar/<number>?t=<token>). There is no customer login: the token in
// the link is the key, so every lookup checks it in constant time and nothing secret leaves here.

export type OrderPhase = 'awaiting_payment' | 'paid' | 'expired' | 'failed' | 'refunded'

export type OrderPaymentView = {
  method: string // a PaymentMethod id: qris, va_bca, va_mandiri, gopay, card, kredivo, ...
  status: PaymentStatus
  expiresAt: Date | null
  vaNumber: string | null // BCA / BNI / BRI / CIMB / Permata
  bank: string | null // bca | bni | bri | cimb | permata
  billKey: string | null // Mandiri bill payment: bill key + biller code
  billerCode: string | null
  qrString: string | null // QRIS payload: render it as a QR code (QRIS, OVO, DANA; GoPay in the mock)
  qrImageUrl: string | null // Midtrans-hosted QR image (QRIS, GoPay); use when qrString is null
  deeplinkUrl: string | null // opens GoPay / ShopeePay on a phone
  redirectUrl: string | null // Midtrans Snap page for card / PayLater
}

export type OrderView = {
  order: Pick<
    Order,
    | 'number'
    | 'status'
    | 'contactName'
    | 'whatsapp'
    | 'email'
    | 'addressLine'
    | 'district'
    | 'city'
    | 'province'
    | 'postalCode'
    | 'addressNote'
    | 'courier'
    | 'courierService'
    | 'shippingIdr'
    | 'subtotalIdr'
    | 'discountIdr'
    | 'voucherCode'
    | 'giftWrap'
    | 'giftMessage'
    | 'totalIdr'
    | 'paymentMethod'
    | 'paymentExpiresAt'
    | 'paidAt'
    | 'createdAt'
    | 'trackingNumber'
    | 'shippedAt'
  >
  items: { productName: string; size: Size; sku: string; quantity: number; unitPriceIdr: number; lineTotalIdr: number; image: string | null; slug: string | null }[]
  payment: OrderPaymentView | null // the latest attempt
  phase: OrderPhase
  canChangeMethod: boolean // pending and the hold hasn't lapsed: offer "Ganti metode pembayaran"
}

function sameToken(a: string, b: string): boolean {
  const x = Buffer.from(a)
  const y = Buffer.from(b)
  return x.length === y.length && timingSafeEqual(x, y)
}

/** Full order row behind a status link (server-only), or null unless the token matches. */
export async function findOrder(number: string, token: string): Promise<OrderDetail | null> {
  if (typeof number !== 'string' || typeof token !== 'string' || number.length > 40 || !token) return null
  const order = await getOrderByNumber(number)
  return order && sameToken(order.accessToken, token) ? order : null
}

const FAILED: PaymentStatus[] = ['deny', 'failure', 'cancel', 'expire']

function phaseOf(status: OrderStatus, expiresAt: Date | null, latest: Payment | undefined, now: Date): OrderPhase {
  switch (status) {
    case 'paid':
    case 'packed':
    case 'shipped':
    case 'delivered':
      return 'paid'
    case 'refunded':
      return 'refunded'
    case 'expired':
      return 'expired'
    case 'cancelled':
      return 'failed'
    case 'pending_payment':
      if (expiresAt && expiresAt <= now) return 'expired'
      return latest && FAILED.includes(latest.status) ? 'failed' : 'awaiting_payment'
  }
}

const text = (v: unknown) => (typeof v === 'string' && v ? v : null)

function paymentView(p: Payment): OrderPaymentView {
  const d = p.details ?? {}
  const mandiri = p.method === 'va_mandiri'
  const snap = p.method === 'card' || p.method === 'kredivo' || p.method === 'akulaku'
  return {
    method: p.method,
    status: p.status,
    expiresAt: p.expiresAt,
    vaNumber: mandiri ? null : p.vaNumber,
    bank: text(d.bank),
    billKey: mandiri ? p.vaNumber : null,
    billerCode: mandiri ? text(d.billerCode) : null,
    qrString: p.qrString,
    qrImageUrl: text(d.qrImageUrl),
    deeplinkUrl: text(d.deeplinkUrl),
    redirectUrl: snap ? p.actionUrl : null,
  }
}

/** Everything the payment, waiting and success pages show. Null unless the token matches. */
export async function getOrderView(number: string, token: string, now = new Date()): Promise<OrderView | null> {
  const o = await findOrder(number, token)
  if (!o) return null
  const latest = o.payments[0]
  return {
    order: {
      number: o.number,
      status: o.status,
      contactName: o.contactName,
      whatsapp: o.whatsapp,
      email: o.email,
      addressLine: o.addressLine,
      district: o.district,
      city: o.city,
      province: o.province,
      postalCode: o.postalCode,
      addressNote: o.addressNote,
      courier: o.courier,
      courierService: o.courierService,
      shippingIdr: o.shippingIdr,
      subtotalIdr: o.subtotalIdr,
      discountIdr: o.discountIdr,
      voucherCode: o.voucherCode,
      giftWrap: o.giftWrap,
      giftMessage: o.giftMessage,
      totalIdr: o.totalIdr,
      paymentMethod: o.paymentMethod,
      paymentExpiresAt: o.paymentExpiresAt,
      paidAt: o.paidAt,
      createdAt: o.createdAt,
      trackingNumber: o.trackingNumber,
      shippedAt: o.shippedAt,
    },
    items: o.items.map((i) => ({
      productName: i.productName,
      size: i.size,
      sku: i.sku,
      quantity: i.quantity,
      unitPriceIdr: i.unitPriceIdr,
      lineTotalIdr: i.unitPriceIdr * i.quantity,
      image: i.image,
      slug: i.slug,
    })),
    payment: latest ? paymentView(latest) : null,
    phase: phaseOf(o.status, o.paymentExpiresAt, latest, now),
    canChangeMethod: canChangePaymentMethod(o, now),
  }
}
