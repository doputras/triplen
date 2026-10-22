import type { PaymentMethod } from '@triplen/db'
import type { ChargeRequest, ChargeResult, Gateway } from './index'
import { midtransEvent, verifyMidtransSignature } from './notification'

// Midtrans Core API for QRIS, VA, Mandiri bill and e-wallets; Snap (hosted page) for card 3DS and PayLater.
// Shapes checked against docs.midtrans.com (Core API charge, Snap request body, Get Status, Cancel, notifications).

type Body = Record<string, unknown>

function config() {
  const production = process.env.MIDTRANS_IS_PRODUCTION === 'true'
  return {
    serverKey: process.env.MIDTRANS_SERVER_KEY ?? '',
    api: production ? 'https://api.midtrans.com' : 'https://api.sandbox.midtrans.com',
    snap: production ? 'https://app.midtrans.com' : 'https://app.sandbox.midtrans.com',
  }
}

async function call(method: 'GET' | 'POST', url: string, body?: Body): Promise<{ http: number; body: Body }> {
  const res = await fetch(url, {
    method,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      Authorization: `Basic ${Buffer.from(`${config().serverKey}:`).toString('base64')}`,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
    cache: 'no-store',
  })
  const json = (await res.json().catch(() => null)) as Body | null
  return { http: res.status, body: json ?? {} }
}

const str = (v: unknown) => (typeof v === 'string' && v ? v : null)
// Core API answers HTTP 200 even for errors; the outcome is the body's status_code.
const accepted = (b: Body) => b.status_code === '200' || b.status_code === '201'
// Cancel answers 200; expire answers 407 "Success, transaction is expired". Either way the attempt can't be paid any more.
const voided = (b: Body) => b.status_code === '200' || b.status_code === '407' || b.transaction_status === 'cancel' || b.transaction_status === 'expire'
// Snap's expiry.start_time format, in WIB.
const wib = (d: Date) => `${new Date(d.getTime() + 7 * 3_600_000).toISOString().replace('T', ' ').slice(0, 19)} +0700`

const SNAP_PAYMENTS: Partial<Record<PaymentMethod, string>> = { card: 'credit_card', kredivo: 'kredivo', akulaku: 'akulaku' }

function coreMethod(req: ChargeRequest): Body {
  const m = req.method
  if (m === 'qris' || m === 'ovo' || m === 'dana') return { payment_type: 'qris', qris: { acquirer: 'gopay' } } // OVO and DANA users scan QRIS
  // Mandiri allows 10 characters for bill_info1 and 30 for bill_info2.
  if (m === 'va_mandiri') return { payment_type: 'echannel', echannel: { bill_info1: 'Pembayaran', bill_info2: `TripleN ${req.orderNumber}` } }
  if (m.startsWith('va_')) return { payment_type: 'bank_transfer', bank_transfer: { bank: m.slice(3) } }
  if (m === 'gopay') return { payment_type: 'gopay', gopay: { enable_callback: true, callback_url: req.returnUrl } }
  if (m === 'shopeepay') return { payment_type: 'shopeepay', shopeepay: { callback_url: req.returnUrl } }
  throw new Error(`No Core API mapping for ${m}`)
}

function coreResult(method: PaymentMethod, b: Body): ChargeResult {
  const actions = (Array.isArray(b.actions) ? b.actions : []) as { name?: string; url?: string }[]
  const action = (name: string) => str(actions.find((a) => a.name === name)?.url)
  const qrImageUrl = action('generate-qr-code')
  const base = { providerRef: str(b.transaction_id), raw: b, redirectUrl: null }
  if (method === 'va_mandiri') return { ...base, vaNumber: str(b.bill_key), details: { billKey: str(b.bill_key), billerCode: str(b.biller_code) } }
  if (method.startsWith('va_')) {
    const va = Array.isArray(b.va_numbers) ? (b.va_numbers[0] as { va_number?: unknown } | undefined)?.va_number : undefined
    return { ...base, vaNumber: str(va) ?? str(b.permata_va_number), details: { bank: method.slice(3) } }
  }
  if (method === 'gopay' || method === 'shopeepay') {
    const deeplinkUrl = action('deeplink-redirect') // ShopeePay has no QR on Core API; GoPay gives both
    return { ...base, actionUrl: deeplinkUrl, details: { deeplinkUrl, qrImageUrl } }
  }
  return { ...base, qrString: str(b.qr_string), actionUrl: qrImageUrl, details: { qrImageUrl, acquirer: str(b.acquirer) } }
}

export const midtransGateway: Gateway = {
  provider: 'midtrans',

  async charge(req) {
    const { api, snap } = config()
    const minutes = Math.max(1, Math.floor((req.expiresAt.getTime() - Date.now()) / 60_000))
    const common = {
      transaction_details: { order_id: req.providerOrderId, gross_amount: req.grossIdr },
      item_details: req.items.map((i) => ({ id: i.id, price: i.priceIdr, quantity: i.quantity, name: i.name.slice(0, 50) })),
      customer_details: {
        first_name: req.customer.name.slice(0, 30), // BCA VA rejects longer names
        email: req.customer.email ?? undefined,
        phone: req.customer.phone, // +62…, the format BNI VA requires
        shipping_address: {
          first_name: req.customer.name.slice(0, 30),
          phone: req.customer.phone,
          address: req.customer.address.slice(0, 255),
          city: req.customer.city,
          postal_code: req.customer.postalCode,
          country_code: 'IDN',
        },
      },
    }

    const snapPayment = SNAP_PAYMENTS[req.method]
    if (snapPayment) {
      const { http, body } = await call('POST', `${snap}/snap/v1/transactions`, {
        ...common,
        enabled_payments: [snapPayment],
        credit_card: { secure: true },
        callbacks: { finish: req.returnUrl },
        // Without start_time Snap counts from when the customer picks a channel; Snap's minimum is 5 minutes.
        expiry: { start_time: wib(new Date()), unit: 'minute', duration: Math.max(5, minutes) },
      })
      const redirectUrl = str(body.redirect_url)
      if (http >= 300 || !redirectUrl) throw new Error(`Snap ${http}: ${JSON.stringify(body.error_messages ?? body)}`)
      return { providerRef: null, actionUrl: redirectUrl, details: { snapToken: str(body.token) }, raw: body, redirectUrl }
    }

    const { http, body } = await call('POST', `${api}/v2/charge`, {
      ...common,
      ...coreMethod(req),
      custom_expiry: { expiry_duration: minutes, unit: 'minute' },
    })
    if (!accepted(body)) throw new Error(`Midtrans charge ${http}/${String(body.status_code)}: ${String(body.status_message)}`)
    return coreResult(req.method, body)
  },

  async status(providerOrderId) {
    const { http, body } = await call('GET', `${config().api}/v2/${encodeURIComponent(providerOrderId)}/status`)
    // Snap transactions return 404 until the customer picks a payment channel.
    if (body.status_code === '404') return null
    if (typeof body.transaction_status !== 'string') throw new Error(`Midtrans status ${http}/${String(body.status_code)}: ${String(body.status_message)}`)
    const gross = Number(body.gross_amount)
    return {
      event: midtransEvent(body.transaction_status, body.fraud_status),
      grossIdr: Number.isFinite(gross) ? Math.round(gross) : null,
      providerRef: str(body.transaction_id),
      raw: body,
    }
  },

  async cancel(payment) {
    if (payment.provider !== 'midtrans' || !payment.providerOrderId) return false
    // Cancel is the card call; every other pending attempt (VA, QRIS, e-wallet, PayLater) is closed with expire.
    const action = payment.method === 'card' ? 'cancel' : 'expire'
    const { body } = await call('POST', `${config().api}/v2/${encodeURIComponent(payment.providerOrderId)}/${action}`)
    // ponytail: a Snap page nobody opened has no transaction at Midtrans (404), so there is nothing to void:
    // it simply lapses at its own expiry. Add a Snap-side close only if Midtrans documents one.
    return voided(body)
  },

  verifyNotification: (body) => verifyMidtransSignature(body, config().serverKey),
}
