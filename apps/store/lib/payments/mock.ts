import { randomInt, randomUUID } from 'node:crypto'
import type { PaymentEvent } from '@triplen/db'
import type { ChargeResult, Gateway } from './index'
import { midtransSignature, verifyMidtransSignature } from './notification'

// Development stand-in for Midtrans. Charges fill the payment row with the same fields the real gateway
// does; outcomes come only from simulatePayment, through the same notification path as the webhook.

export const MOCK_SERVER_KEY = 'triplen-mock-server-key'

const g = globalThis as unknown as { triplenMockOutcomes?: Map<string, { event: PaymentEvent; grossIdr: number }> }
const outcomes = (g.triplenMockOutcomes ??= new Map()) // survives dev hot reloads, not restarts

const digits = (n: number) => Array.from({ length: n }, () => randomInt(10)).join('')
const tlv = (id: string, value: string) => id + String(value.length).padStart(2, '0') + value

/** CRC-16/CCITT-FALSE, the checksum QRIS (EMVCo) puts in tag 63. */
function crc16(s: string): string {
  let crc = 0xffff
  for (const byte of Buffer.from(s)) {
    crc ^= byte << 8
    for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** A dynamic QRIS payload that real QR libraries accept. Merchant ids and NMID are placeholders. */
function qris(amountIdr: number, reference: string): string {
  const payload =
    tlv('00', '01') +
    tlv('01', '12') +
    tlv('26', tlv('00', 'COM.GO-JEK.WWW') + tlv('01', '936009140000000000') + tlv('02', 'G000000000') + tlv('03', 'UKE')) +
    tlv('51', tlv('00', 'ID.CO.QRIS.WWW') + tlv('02', 'ID1000000000000') + tlv('03', 'UKE')) +
    tlv('52', '5651') +
    tlv('53', '360') +
    tlv('54', `${amountIdr}.00`) +
    tlv('58', 'ID') +
    tlv('59', 'TripleN Sleepwear') +
    tlv('60', 'BANDUNG') +
    tlv('61', '40131') +
    tlv('62', tlv('05', reference.slice(0, 25))) +
    '6304'
  return payload + crc16(payload)
}

const VA_PREFIX: Record<string, string> = { bca: '3901', bni: '9888', bri: '8578', cimb: '2810', permata: '8500' }

export const mockGateway: Gateway = {
  provider: 'mock',

  async charge(req) {
    const m = req.method
    const base: ChargeResult = {
      providerRef: randomUUID(),
      raw: { mock: true, status_code: '201', transaction_status: 'pending', order_id: req.providerOrderId, gross_amount: `${req.grossIdr}.00` },
      redirectUrl: null,
    }
    // No hosted page in development: card and PayLater land straight on the order page.
    if (m === 'card' || m === 'kredivo' || m === 'akulaku') {
      return { ...base, providerRef: null, actionUrl: req.returnUrl, details: { snapToken: randomUUID() }, redirectUrl: req.returnUrl }
    }
    if (m === 'va_mandiri') {
      const billKey = digits(12)
      return { ...base, vaNumber: billKey, details: { billKey, billerCode: '70012' } }
    }
    if (m.startsWith('va_')) {
      const bank = m.slice(3)
      return { ...base, vaNumber: VA_PREFIX[bank] + digits(12), details: { bank } }
    }
    if (m === 'gopay' || m === 'shopeepay') {
      // The real GoPay gives a QR image URL instead of a string; there is no image to point at here.
      const qrString = m === 'gopay' ? qris(req.grossIdr, req.providerOrderId) : null
      return { ...base, actionUrl: req.returnUrl, qrString, details: { deeplinkUrl: req.returnUrl, qrImageUrl: null } }
    }
    return { ...base, qrString: qris(req.grossIdr, req.providerOrderId), details: { qrImageUrl: null, acquirer: 'gopay' } }
  },

  async status(providerOrderId) {
    const o = outcomes.get(providerOrderId)
    if (!o) return null
    return { event: o.event, grossIdr: o.grossIdr, providerRef: null, raw: { mock: true, order_id: providerOrderId, transaction_status: o.event, gross_amount: `${o.grossIdr}.00` } }
  },

  async cancel(payment) {
    if (payment.provider !== 'mock' || !payment.providerOrderId) return false
    outcomes.set(payment.providerOrderId, { event: 'cancel', grossIdr: payment.grossIdr })
    return true
  },

  verifyNotification: (body) => verifyMidtransSignature(body, MOCK_SERVER_KEY),
}

/** Sets the mock's outcome for an attempt and returns the signed notification Midtrans would send. */
export function mockNotification(providerOrderId: string, event: 'settlement' | 'expire' | 'deny', grossIdr: number): Record<string, unknown> {
  outcomes.set(providerOrderId, { event, grossIdr })
  const statusCode = event === 'settlement' ? '200' : '202'
  const grossAmount = `${grossIdr}.00`
  return {
    order_id: providerOrderId,
    status_code: statusCode,
    gross_amount: grossAmount,
    transaction_status: event,
    signature_key: midtransSignature(providerOrderId, statusCode, grossAmount, MOCK_SERVER_KEY),
  }
}
