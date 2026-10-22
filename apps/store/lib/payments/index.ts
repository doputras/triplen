import 'server-only'
import {
  applyPaymentEvent,
  closePaymentAttempt,
  recordCharge,
  type ChargeData,
  type Order,
  type Payment,
  type PaymentEvent,
  type PaymentMethod,
  type PaymentOutcome,
  type PlacedOrder,
} from '@triplen/db'
import { midtransGateway } from './midtrans'
import { mockGateway } from './mock'
import { sandboxInProduction } from './notification'

export type ChargeRequest = {
  providerOrderId: string // Midtrans order_id for this attempt
  orderNumber: string
  method: PaymentMethod
  grossIdr: number
  expiresAt: Date
  items: { id: string; name: string; priceIdr: number; quantity: number }[] // sums exactly to grossIdr
  customer: { name: string; phone: string; email: string | null; address: string; city: string; postalCode: string }
  returnUrl: string // where e-wallet apps and Snap send the customer back
}
export type ChargeResult = ChargeData & { redirectUrl: string | null } // redirectUrl: Snap page for card / PayLater
export type GatewayStatus = { event: PaymentEvent; grossIdr: number | null; providerRef: string | null; raw: Record<string, unknown> }

export interface Gateway {
  provider: 'midtrans' | 'mock'
  charge(req: ChargeRequest): Promise<ChargeResult>
  /** Current status at the gateway, or null when it doesn't know the attempt (yet). */
  status(providerOrderId: string): Promise<GatewayStatus | null>
  /** Best-effort void of a pending attempt. True when it can no longer be paid. */
  cancel(payment: Payment): Promise<boolean>
  verifyNotification(body: Record<string, unknown>): boolean
}

/** Midtrans when MIDTRANS_SERVER_KEY is set; the mock in development; a hard error in production. */
export function gateway(): Gateway {
  if (process.env.MIDTRANS_SERVER_KEY) {
    if (sandboxInProduction(process.env)) {
      throw new Error('Production build on the Midtrans sandbox (MIDTRANS_IS_PRODUCTION is not "true", or the key starts with SB-). Set ALLOW_SANDBOX=1 only for a staging deploy.')
    }
    return midtransGateway
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('MIDTRANS_SERVER_KEY is not set. The mock payment gateway only runs outside production.')
  }
  return mockGateway
}

export const storeUrl = () => (process.env.STORE_URL || 'http://localhost:3000').replace(/\/+$/, '')

/** The customer's order status link. The token is the only thing protecting it. */
export const orderPath = (order: Pick<Order, 'number' | 'accessToken'>) => `/bayar/${order.number}?t=${encodeURIComponent(order.accessToken)}`

/**
 * Charges a freshly created attempt and stores what the gateway returned. A failed charge closes the
 * attempt as 'failure' and still sends the customer to the order page, where they can pick another method.
 */
export async function chargeAttempt({ order, items, payment }: PlacedOrder): Promise<{ redirect: string; charged: boolean }> {
  const gw = gateway()
  const lineItems: ChargeRequest['items'] = [
    ...items.map((i) => ({ id: i.sku, name: `${i.productName} ${i.size}`, priceIdr: i.unitPriceIdr, quantity: i.quantity })),
    ...(order.shippingIdr > 0 ? [{ id: 'shipping', name: order.courierService, priceIdr: order.shippingIdr, quantity: 1 }] : []),
    ...(order.discountIdr > 0 ? [{ id: 'discount', name: `Voucher ${order.voucherCode ?? ''}`.trim(), priceIdr: -order.discountIdr, quantity: 1 }] : []),
  ]
  try {
    const { redirectUrl, ...data } = await gw.charge({
      providerOrderId: payment.providerOrderId!,
      orderNumber: order.number,
      method: payment.method as PaymentMethod,
      grossIdr: payment.grossIdr,
      expiresAt: payment.expiresAt ?? order.paymentExpiresAt!,
      items: lineItems,
      customer: {
        name: order.contactName,
        phone: `+${order.whatsapp}`,
        email: order.email,
        address: `${order.addressLine}, ${order.district}`,
        city: order.city,
        postalCode: order.postalCode,
      },
      returnUrl: storeUrl() + orderPath(order),
    })
    await recordCharge(payment.id, data)
    return { redirect: redirectUrl ?? orderPath(order), charged: true }
  } catch (e) {
    console.error(`[payments] charge ${payment.providerOrderId} failed`, e)
    await closePaymentAttempt(payment.id, 'failure', { error: e instanceof Error ? e.message : String(e) })
    return { redirect: orderPath(order), charged: false }
  }
}

/** Voids the attempt a customer switched away from. Never throws: a late payment on it is still handled. */
export async function voidAttempt(previous: Payment | null): Promise<void> {
  if (!previous || previous.status !== 'pending') return
  try {
    if (await gateway().cancel(previous)) await closePaymentAttempt(previous.id, 'cancel')
  } catch (e) {
    console.error(`[payments] cancel ${previous.providerOrderId} failed`, e)
  }
}

/** Re-fetches an attempt's status from the gateway and applies it. Never trusts a notification body. */
export async function syncPayment(providerOrderId: string, gw = gateway()): Promise<PaymentOutcome | 'ignored'> {
  const s = await gw.status(providerOrderId)
  if (!s) return 'ignored'
  const outcome = await applyPaymentEvent(providerOrderId, s.event, { providerRef: s.providerRef, raw: s.raw, grossIdr: s.grossIdr })
  if (outcome === 'needs_refund' || outcome === 'reversed' || outcome === 'amount_mismatch') {
    console.warn(`[payments] ${providerOrderId}: ${outcome}, needs a person to look at it`)
  }
  return outcome
}

export type NotificationResult = { status: 200 | 400 | 401 | 503; outcome?: PaymentOutcome | 'ignored' }

/** The webhook: signature first, then the status straight from the gateway. */
export async function handleNotification(body: unknown): Promise<NotificationResult> {
  if (!body || typeof body !== 'object') return { status: 400 }
  const gw = gateway()
  const n = body as Record<string, unknown>
  if (!gw.verifyNotification(n)) return { status: 401 }
  try {
    return { status: 200, outcome: await syncPayment(String(n.order_id), gw) } // not_found / ignored also get 200, so Midtrans stops retrying
  } catch (e) {
    console.error(`[payments] notification ${String(n.order_id)} failed`, e)
    return { status: 503 } // Midtrans retries a 503 four times
  }
}
