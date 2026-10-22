'use server'

import { revalidatePath } from 'next/cache'
import { cookies } from 'next/headers'
import { z } from 'zod'
import {
  HOLD_GRACE_MINUTES,
  OrderError,
  claimPaymentCheck,
  createOrderFromCart,
  getCart,
  isPaymentMethod,
  normalizeWhatsapp,
  quoteShipping,
  releaseExpiredHolds,
  saveCheckoutDetails,
  searchDestinations,
  startPaymentAttempt,
  type OrderErrorCode,
  type OrderStatus,
  type PaymentStatus,
  type ShippingOption,
} from '@triplen/db'
import { ATTRIBUTION_PARAMS } from '@/lib/attribution'
import { bagId } from '@/lib/bag'
import { findOrder, getOrderView, type OrderPhase } from '@/lib/orders'
import { chargeAttempt, gateway, handleNotification, syncPayment, voidAttempt } from '@/lib/payments'
import { mockNotification } from '@/lib/payments/mock'

/** `field` names the form control the message is about; `options` are the couriers the address really gets. */
export type CheckoutResult = { ok: true } | { ok: false; message: string; field?: string; options?: ShippingOption[] }
export type PayResult = { ok: true; redirect: string } | { ok: false; message: string }
export type PaymentStatusResult =
  | { ok: true; phase: OrderPhase; orderStatus: OrderStatus; paymentStatus: PaymentStatus | null }
  | { ok: false; message: string }

// Customer-facing copy: Bahasa Indonesia, "kamu", calm, no exclamation marks.
const MESSAGES: Record<Exclude<OrderErrorCode, 'insufficient_stock'>, string> = {
  empty_cart: 'Keranjangmu masih kosong.',
  no_checkout: 'Lengkapi kontak dan alamat pengiriman dulu.',
  invalid_whatsapp: 'Nomor WhatsApp belum benar. Contoh: 0812 2045 7781.',
  courier_unavailable: 'Layanan kurir ini sudah tidak tersedia, pilih yang lain.',
  not_found: 'Pesanan ini tidak kami temukan.',
  not_pending: 'Pesanan ini sudah tidak menunggu pembayaran.',
  hold_expired: 'Waktu pembayaran pesanan ini sudah habis. Silakan pesan ulang dari keranjang.',
}

function orderFailure(e: unknown): { ok: false; message: string; field?: string } {
  if (!(e instanceof OrderError)) throw e
  if (e.code === 'insufficient_stock' && e.line) {
    const { productName, size, available } = e.line
    return {
      ok: false,
      message: available > 0 ? `Stok ${productName} ukuran ${size} tinggal ${available}. Ubah jumlahnya di keranjang.` : `${productName} ukuran ${size} baru saja habis. Ubah keranjangmu dulu.`,
    }
  }
  const field = e.code === 'invalid_whatsapp' ? 'whatsapp' : e.code === 'courier_unavailable' ? 'shipping' : undefined
  return { ok: false, message: MESSAGES[e.code as keyof typeof MESSAGES] ?? MESSAGES.not_found, ...(field ? { field } : {}) }
}

const required = (max: number, message: string) => z.string({ error: message }).trim().min(1, message).max(max, message)
const optional = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((v) => v || undefined)

const checkoutSchema = z.object({
  name: required(80, 'Tulis nama penerima.'),
  whatsapp: z.string({ error: MESSAGES.invalid_whatsapp }).refine((v) => normalizeWhatsapp(v) !== null, MESSAGES.invalid_whatsapp),
  email: optional(120, 'Alamat email belum benar.').refine((v) => !v || z.email().safeParse(v).success, 'Alamat email belum benar.'),
  addressLine: required(200, 'Tulis alamat lengkap: jalan, nomor rumah, RT/RW.'),
  district: required(80, 'Tulis kecamatan.'),
  city: required(80, 'Tulis kota atau kabupaten.'),
  province: required(80, 'Tulis provinsi.'),
  postalCode: z.string({ error: 'Kode pos terdiri dari 5 angka.' }).trim().regex(/^\d{5}$/, 'Kode pos terdiri dari 5 angka.'),
  addressNote: optional(200, 'Catatan untuk kurir maksimal 200 karakter.'),
  // The courier radio's value: "<courier>|<service>", e.g. "jne|REG".
  shipping: z.string({ error: 'Pilih kurir pengiriman.' }).regex(/^[a-z0-9]{2,20}\|[^|]{1,40}$/, 'Pilih kurir pengiriman.'),
  destinationId: optional(40, 'Alamat belum benar.'),
})

const NOT_FOUND = 'Alamat ini belum kami temukan. Pilih kecamatan dari daftar pencarian.'
const placeName = (s: string) => s.toLowerCase().replace(/^\s*(kec\.?|kecamatan)\s+/, '').replace(/\s+/g, ' ').trim()

/**
 * The RajaOngkir destination for an address typed without picking from the search (no JavaScript, or by hand):
 * the result with the same postal code and kecamatan. Undefined when the search is unavailable (flat rates apply),
 * null when it works and nothing matches.
 */
async function destinationFor(postalCode: string, district: string): Promise<string | null | undefined> {
  const found = await searchDestinations(postalCode)
  if (!found) return undefined
  return found.find((d) => d.postalCode === postalCode && placeName(d.district) === placeName(district))?.id ?? null
}

/** Step 1: contact, address and courier, saved on the bag. Never takes a price: the server quotes the chosen service. */
export async function saveCheckout(input: FormData | Record<string, unknown>): Promise<CheckoutResult> {
  const parsed = checkoutSchema.safeParse(input instanceof FormData ? Object.fromEntries(input) : input)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    return { ok: false, message: issue.message, field: String(issue.path[0]) }
  }
  const cart = await getCart(await bagId())
  if (!cart?.lines.length) return { ok: false, message: MESSAGES.empty_cart }

  const { shipping, ...details } = parsed.data
  const [courier, service] = shipping.split('|')
  let destinationId = details.destinationId
  if (!destinationId) {
    const found = await destinationFor(details.postalCode, details.district)
    if (found === null) return { ok: false, message: NOT_FOUND, field: 'district' }
    destinationId = found
  }
  try {
    await saveCheckoutDetails(cart.id, { ...details, courier, service, destinationId })
  } catch (e) {
    const failure = orderFailure(e)
    // The couriers this address really gets, so the form (with or without JavaScript) can offer them.
    return failure.field === 'shipping' ? { ...failure, options: (await quoteShipping({ destinationId, city: details.city, kg: cart.kg })).options } : failure
  }
  return { ok: true }
}

// Campaign attribution, if the visitor arrived with it: proxy.ts keeps the landing-URL params as cookies of the
// same names; _fbp and _fbc are Meta's own cookies (nothing sets them until a pixel is installed).
const ATTRIBUTION_COOKIES = [...ATTRIBUTION_PARAMS, '_fbp', '_fbc']

async function readAttribution(): Promise<Record<string, string>> {
  const jar = await cookies()
  return Object.fromEntries(ATTRIBUTION_COOKIES.flatMap((k) => (jar.get(k)?.value ? [[k, jar.get(k)!.value.slice(0, 255)]] : [])))
}

/**
 * Step 2: turns the bag into an order and charges it. `redirect` is /bayar/<number>?t=<token> for
 * QRIS / VA / e-wallet (and when the charge failed, so the customer can pick another method), or the
 * Midtrans Snap page for card and PayLater.
 */
export async function placeOrder(method: string): Promise<PayResult> {
  if (!isPaymentMethod(method)) return { ok: false, message: 'Pilih cara bayar dulu.' }
  const cartId = await bagId()
  if (!cartId) return { ok: false, message: MESSAGES.empty_cart }
  let placed
  try {
    placed = await createOrderFromCart({ cartId, method, provider: gateway().provider, attribution: await readAttribution() })
  } catch (e) {
    // The courier price changed or the service went away since step 1: back there to pick again (nothing was charged).
    if (e instanceof OrderError && e.code === 'courier_unavailable') return { ok: true, redirect: '/checkout?kurir=berubah' }
    return orderFailure(e)
  }
  // No revalidatePath here: re-rendering /checkout/bayar with the now-empty bag would redirect to
  // /keranjang before the client's full-page navigation to the payment screen, which loads fresh anyway.
  const { redirect } = await chargeAttempt(placed)
  return { ok: true, redirect }
}

/** A new attempt with another method on a pending order; the old one is voided at Midtrans. */
export async function changePaymentMethod(number: string, token: string, method: string): Promise<PayResult> {
  if (!isPaymentMethod(method)) return { ok: false, message: 'Pilih cara bayar dulu.' }
  const order = await findOrder(number, token)
  if (!order) return { ok: false, message: MESSAGES.not_found }
  let attempt
  try {
    attempt = await startPaymentAttempt(order.id, method, gateway().provider)
  } catch (e) {
    return orderFailure(e)
  }
  const { redirect, charged } = await chargeAttempt(attempt)
  if (charged) await voidAttempt(attempt.previous) // a failed switch leaves the customer's working attempt alone
  revalidatePath(`/bayar/${order.number}`)
  return { ok: true, redirect }
}

/** For the waiting screens to poll (every 5 s or slower). Asks Midtrans directly when a notification is late. */
export async function getPaymentStatus(number: string, token: string): Promise<PaymentStatusResult> {
  const order = await findOrder(number, token)
  if (!order) return { ok: false, message: MESSAGES.not_found }
  const latest = order.payments[0]
  // Nobody else may be around to end an expired hold: do it here too (the cron does it every 5 minutes).
  if (order.status === 'pending_payment' && order.paymentExpiresAt && order.paymentExpiresAt.getTime() + HOLD_GRACE_MINUTES * 60_000 < Date.now()) {
    await releaseExpiredHolds().catch((e) => console.error('[holds] release failed', e))
  }
  // ponytail: at most one gateway check per attempt every 10 s, even when the gateway knows nothing yet.
  if (order.status === 'pending_payment' && latest?.status === 'pending' && latest.providerOrderId && (await claimPaymentCheck(latest.id))) {
    await syncPayment(latest.providerOrderId).catch((e) => console.error('[payments] status check failed', e))
  }
  const view = await getOrderView(number, token)
  if (!view) return { ok: false, message: MESSAGES.not_found }
  return { ok: true, phase: view.phase, orderStatus: view.order.status, paymentStatus: view.payment?.status ?? null }
}

/** Development only: pretend Midtrans reported an outcome for the latest attempt, via the webhook's code path. */
export async function simulatePayment(number: string, token: string, outcome: 'settlement' | 'expire' | 'deny'): Promise<{ ok: true; outcome: string } | { ok: false; message: string }> {
  if (process.env.NODE_ENV === 'production' || process.env.MIDTRANS_SERVER_KEY) {
    return { ok: false, message: 'Simulasi pembayaran hanya tersedia di mode pengembangan.' }
  }
  if (outcome !== 'settlement' && outcome !== 'expire' && outcome !== 'deny') return { ok: false, message: 'Hasil simulasi tidak dikenal.' }
  const order = await findOrder(number, token)
  const latest = order?.payments[0]
  if (!order || !latest?.providerOrderId) return { ok: false, message: MESSAGES.not_found }
  const result = await handleNotification(mockNotification(latest.providerOrderId, outcome, latest.grossIdr))
  revalidatePath(`/bayar/${order.number}`)
  return result.status === 200 ? { ok: true, outcome: String(result.outcome) } : { ok: false, message: 'Simulasi gagal diproses.' }
}
