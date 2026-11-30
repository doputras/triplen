'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import {
  OrderError,
  cancelManualOrder,
  createManualOrder,
  db,
  markManualOrderPaid,
  orders,
  parcelKg,
  productVariants,
  products,
  quoteShipping,
  searchDestinations,
  type ShippingOption,
} from '@triplen/db'
import type { DestinationSearchResult } from '@triplen/ui'
import { and, eq, inArray } from 'drizzle-orm'
import { NEXT_STATUS } from '@/components/orders/status'
import { FULFILMENT_ROLES, requireStaff } from '@/lib/auth'

export type AdvanceState = { error: string } | null

const input = z.object({
  number: z.string().min(1).max(40),
  from: z.enum(['paid', 'packed', 'shipped']),
  // The courier's resi: letters, digits and a few separators.
  tracking: z.string().trim().max(60).optional(),
})
const TRACKING = /^[A-Za-z0-9][A-Za-z0-9._/-]{3,59}$/

/**
 * Moves an order one step: paid -> packed -> shipped (needs the resi) -> delivered.
 * The update only matches while the order is still in the status the page showed, so a double click
 * or a colleague moving it first changes nothing and the staff member is told.
 */
export async function advanceOrder(_: AdvanceState, formData: FormData): Promise<AdvanceState> {
  await requireStaff(FULFILMENT_ROLES)
  const parsed = input.safeParse({ number: formData.get('number'), from: formData.get('from'), tracking: formData.get('tracking') ?? undefined })
  if (!parsed.success) return { error: 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.' }
  const { number, from, tracking } = parsed.data
  const to = NEXT_STATUS[from]!

  if (to === 'shipped' && !(tracking && TRACKING.test(tracking))) {
    return { error: 'Isi nomor resi dari kurir (huruf dan angka, minimal 4 karakter).' }
  }

  const [moved] = await db
    .update(orders)
    .set(to === 'shipped' ? { status: to, trackingNumber: tracking, shippedAt: new Date() } : { status: to })
    .where(and(eq(orders.number, number), eq(orders.status, from)))
    .returning({ id: orders.id })

  revalidatePath('/', 'layout') // list, detail, pipeline counts and the nav badge
  if (!moved) return { error: 'Status pesanan ini sudah berubah. Halaman dimuat ulang dengan status terbaru.' }
  return null
}

// --- Manual orders (Pesanan manual) ---

const UNAVAILABLE = 'Pencarian alamat sedang tidak tersedia. Isi kecamatan, kota, provinsi dan kode pos sendiri.'

/** The address search on /pesanan/baru. Staff only: the courier API has a daily quota. */
export async function findDestinations(query: unknown): Promise<DestinationSearchResult> {
  await requireStaff(FULFILMENT_ROLES)
  if (typeof query !== 'string' || query.length > 60) return { ok: true, results: [] }
  const results = await searchDestinations(query)
  return results ? { ok: true, results } : { ok: false, message: UNAVAILABLE }
}

const quoteInput = z.object({
  destinationId: z.string().max(40).optional(),
  city: z.string().max(80),
  items: z.array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(1000) })).max(50),
})

/** Courier options for the chosen items going to this address: live rates (cached), or the flat list when unavailable. */
export async function manualShippingOptions(raw: unknown): Promise<ShippingOption[]> {
  await requireStaff(FULFILMENT_ROLES)
  const parsed = quoteInput.safeParse(raw)
  if (!parsed.success || !parsed.data.city.trim()) return []
  const { destinationId, city, items } = parsed.data
  const rows = items.length
    ? await db
        .select({ id: productVariants.id, weightGrams: products.weightGrams })
        .from(productVariants)
        .innerJoin(products, eq(products.id, productVariants.productId))
        .where(inArray(productVariants.id, items.map((i) => i.variantId)))
    : []
  const weight = new Map(rows.map((r) => [r.id, r.weightGrams]))
  const kg = parcelKg(items.map((i) => ({ weightGrams: weight.get(i.variantId) ?? 0, quantity: i.quantity })))
  return (await quoteShipping({ destinationId: destinationId || null, city, kg })).options
}

export type ManualOrderState = { ok: false; error: string; field?: string } | null

const money = z.coerce.number().int().min(0).max(1_000_000_000)
const manualInput = z.object({
  channel: z.enum(['whatsapp', 'instagram', 'shopee', 'tokopedia', 'offline']),
  contactName: z.string().trim().min(1).max(80),
  phone: z.string().trim().min(1).max(30),
  addressLine: z.string().trim().min(1).max(300),
  district: z.string().trim().min(1).max(80),
  city: z.string().trim().min(1).max(80),
  province: z.string().trim().min(1).max(80),
  postalCode: z.string().trim().regex(/^\d{5}$/),
  addressNote: z.string().trim().max(200).optional(),
  destinationId: z.string().trim().max(40).optional(),
  items: z
    .array(z.object({ variantId: z.uuid(), quantity: z.number().int().min(1).max(1000), unitPriceIdr: z.number().int().min(0).max(1_000_000_000) }))
    .min(1)
    .max(50),
  discountIdr: money,
  courier: z.string().trim().min(1).max(20),
  courierService: z.string().trim().min(1).max(80),
  shippingIdr: money,
  paymentMethod: z.enum(['transfer', 'cash', 'cod', 'marketplace']),
  paid: z.enum(['1', '0']),
})

const FIELD_ERROR: Record<string, string> = {
  channel: 'Pilih saluran pesanan.',
  contactName: 'Isi nama penerima.',
  phone: 'Isi nomor HP penerima.',
  addressLine: 'Isi alamat lengkap.',
  district: 'Isi kecamatan.',
  city: 'Isi kota atau kabupaten.',
  province: 'Isi provinsi.',
  postalCode: 'Kode pos terdiri dari 5 angka.',
  items: 'Tambahkan minimal satu barang dengan jumlah dan harga yang benar.',
  discountIdr: 'Diskon harus berupa angka rupiah, 0 atau lebih.',
  courier: 'Pilih kurir, atau isi kurir lain.',
  courierService: 'Isi nama kurir dan layanannya.',
  shippingIdr: 'Isi ongkir dalam rupiah, 0 atau lebih.',
  paymentMethod: 'Pilih metode pembayaran.',
}

/** Creates a staff-entered order and opens it. Every refusal comes back in Bahasa with the field to focus. */
export async function submitManualOrder(_: ManualOrderState, formData: FormData): Promise<ManualOrderState> {
  await requireStaff(FULFILMENT_ROLES)
  let items: unknown
  try {
    items = JSON.parse(String(formData.get('items') ?? '[]'))
  } catch {
    items = []
  }
  const text = (k: string) => (formData.get(k) ?? undefined) as string | undefined
  const parsed = manualInput.safeParse({
    channel: text('channel'),
    contactName: text('contactName'),
    phone: text('phone'),
    addressLine: text('addressLine'),
    district: text('district'),
    city: text('city'),
    province: text('province'),
    postalCode: text('postalCode'),
    addressNote: text('addressNote') || undefined,
    destinationId: text('destinationId') || undefined,
    items,
    discountIdr: text('discountIdr') || 0,
    courier: text('courier'),
    courierService: text('courierService'),
    shippingIdr: text('shippingIdr'),
    paymentMethod: text('paymentMethod'),
    paid: text('paid'),
  })
  if (!parsed.success) {
    const field = String(parsed.error.issues[0]?.path[0] ?? '')
    return { ok: false, error: FIELD_ERROR[field] ?? 'Periksa lagi isian formulir.', field }
  }
  const d = parsed.data
  if (new Set(d.items.map((i) => i.variantId)).size !== d.items.length) {
    return { ok: false, error: 'Ukuran ini sudah ada di daftar. Gabungkan jumlahnya dalam satu baris.', field: 'items' }
  }

  let number: string
  try {
    const { order } = await createManualOrder({ ...d, paid: d.paid === '1' })
    number = order.number
  } catch (e) {
    if (!(e instanceof OrderError)) throw e
    if (e.code === 'insufficient_stock' && e.line) {
      const l = e.line
      return { ok: false, field: 'items', error: `Stok ${l.productName} ukuran ${l.size} tidak cukup: kamu minta ${l.requested}, tersedia ${l.available}.` }
    }
    if (e.code === 'invalid_whatsapp') {
      return { ok: false, field: 'phone', error: 'Nomor HP tidak valid. Pakai nomor seluler Indonesia, misalnya 0812 3456 7890. Nomor tersamar seperti ******47 hanya untuk Shopee dan Tokopedia.' }
    }
    if (e.code === 'invalid_amount') {
      return { ok: false, field: 'items', error: 'Periksa jumlah dan harga: jumlah minimal 1, harga di atas 0, ongkir dan diskon tidak negatif, dan diskon tidak lebih dari subtotal.' }
    }
    if (e.code === 'not_found') return { ok: false, field: 'items', error: 'Ada barang yang sudah tidak tersedia. Muat ulang halaman lalu pilih lagi.' }
    return { ok: false, error: 'Pesanan belum bisa dibuat. Periksa isian lalu coba lagi.' }
  }
  revalidatePath('/', 'layout')
  redirect(`/pesanan/${number}`)
}

const settleInput = z.object({ number: z.string().min(1).max(40), intent: z.enum(['paid', 'cancel']) })

/** "Tandai sudah dibayar" or "Batalkan" on a pending manual order. False from the database = someone changed it first. */
export async function settleManualOrder(_: AdvanceState, formData: FormData): Promise<AdvanceState> {
  await requireStaff(FULFILMENT_ROLES)
  const parsed = settleInput.safeParse({ number: formData.get('number'), intent: formData.get('intent') })
  if (!parsed.success) return { error: 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.' }
  const { number, intent } = parsed.data
  const done = intent === 'paid' ? await markManualOrderPaid(number) : await cancelManualOrder(number)
  revalidatePath('/', 'layout')
  if (!done) return { error: 'Status pesanan ini sudah berubah. Halaman dimuat ulang dengan status terbaru.' }
  return null
}

