import { createHash, timingSafeEqual } from 'node:crypto'
import type { PaymentEvent } from '@triplen/db'

// Pure Midtrans notification helpers (no secrets read here, no server-only import) so they can be unit-tested.

/** signature_key = SHA512(order_id + status_code + gross_amount + server key), hex. */
export function midtransSignature(orderId: string, statusCode: string, grossAmount: string, serverKey: string): string {
  return createHash('sha512').update(orderId + statusCode + grossAmount + serverKey).digest('hex')
}

/** Constant-time check of a notification body's signature_key. */
export function verifyMidtransSignature(body: Record<string, unknown>, serverKey: string): boolean {
  const { order_id, status_code, gross_amount, signature_key } = body
  if (!serverKey || typeof order_id !== 'string' || typeof status_code !== 'string' || typeof gross_amount !== 'string' || typeof signature_key !== 'string') {
    return false
  }
  const expected = Buffer.from(midtransSignature(order_id, status_code, gross_amount, serverKey))
  const given = Buffer.from(signature_key.toLowerCase())
  return expected.length === given.length && timingSafeEqual(expected, given)
}

/** Midtrans transaction_status (+ fraud_status for card capture) → the event the order code acts on. */
export function midtransEvent(transactionStatus: unknown, fraudStatus: unknown): PaymentEvent {
  switch (transactionStatus) {
    case 'capture':
      if (fraudStatus === 'deny') return 'deny'
      return fraudStatus === 'challenge' ? 'pending' : 'settlement' // challenge waits for review in the dashboard
    case 'settlement':
    case 'deny':
    case 'cancel':
    case 'expire':
    case 'failure':
    case 'refund':
    case 'partial_refund':
      return transactionStatus
    case 'chargeback':
      return 'refund'
    case 'partial_chargeback':
      return 'partial_refund'
    default:
      return 'pending' // pending, authorize, or a status added later
  }
}

/**
 * True when a production build is set up for the Midtrans sandbox, where simulator "payments" would count as real.
 * ALLOW_SANDBOX=1 opts a staging deploy in on purpose.
 */
export function sandboxInProduction(env: Record<string, string | undefined>): boolean {
  if (env.NODE_ENV !== 'production' || env.ALLOW_SANDBOX === '1') return false
  return env.MIDTRANS_IS_PRODUCTION !== 'true' || !!env.MIDTRANS_SERVER_KEY?.startsWith('SB-')
}
