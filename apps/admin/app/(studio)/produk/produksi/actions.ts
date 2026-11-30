'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { db, isUuid, partners, productionOrders, products } from '@triplen/db'
import { and, eq, like } from 'drizzle-orm'
import { OPEN_STAGES, nextStage, poNumber, type PoStage, type Quantities } from '@/components/inventory/production'
import { SIZE_ORDER } from '@/components/inventory/stock'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'

const FIELDS = ['productId', 'tailorId', 'quantities', 'feePerPiece', 'dueDate', 'note'] as const
type Field = (typeof FIELDS)[number]
export type OrderState = { ok: true; message: string } | { ok: false; error: string; field?: Field } | null
const fail = (error: string, field?: Field) => ({ ok: false, error, field }) as const

const input = z.object({
  productId: z.string().refine(isUuid, 'Pilih set.'),
  tailorId: z.string().refine(isUuid, 'Pilih penjahit.'),
  feePerPiece: z
    .string()
    .trim()
    .refine((v) => !v || /^\d{1,8}$/.test(v), 'Isi ongkos jahit dengan bilangan bulat Rupiah, misalnya 35000.')
    .transform((v) => (v ? Number(v) : null)),
  dueDate: z
    .string()
    .trim()
    .refine((v) => !v || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), 'Isi tanggal dengan benar.')
    .transform((v) => v || null),
  note: z
    .string()
    .trim()
    .max(300, 'Catatan maksimal 300 karakter.')
    .transform((v) => v || null),
})

const isUniqueViolation = (e: unknown) => ((e as { code?: string; cause?: { code?: string } }).code ?? (e as { cause?: { code?: string } }).cause?.code) === '23505'

/**
 * Creates a production order for a set and sends staff to the list. Quantities come as qty_S..qty_XXL and only the sizes the
 * set offers count. The number is PO-YYMM-NN; two people creating at once can pick the same NN, so a unique conflict retries.
 */
export async function createOrder(_: OrderState, formData: FormData): Promise<OrderState> {
  await requireStaff(STOCK_ROLES)
  const parsed = input.safeParse({ productId: '', tailorId: '', feePerPiece: '', dueDate: '', note: '', ...Object.fromEntries(formData) })
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const field = FIELDS.find((f) => f === issue.path[0])
    return fail(field ? issue.message : 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.', field)
  }
  const { productId, tailorId, feePerPiece, dueDate, note } = parsed.data

  const set = await db.query.products.findFirst({ where: eq(products.id, productId), columns: { status: true }, with: { variants: { columns: { size: true } } } })
  if (!set || set.status === 'archived') return fail('Set ini tidak ditemukan atau sudah diarsipkan. Pilih set dari daftar.', 'productId')
  const tailor = await db.query.partners.findFirst({ where: eq(partners.id, tailorId), columns: { kind: true, active: true } })
  if (tailor?.kind !== 'tailor' || !tailor.active) return fail('Penjahit tidak ditemukan atau sudah nonaktif. Pilih penjahit dari daftar.', 'tailorId')

  const offered = new Set<string>(set.variants.map((v) => v.size))
  const quantities: Quantities = {}
  for (const size of SIZE_ORDER) {
    if (!offered.has(size)) continue
    const raw = String(formData.get(`qty_${size}`) ?? '').trim()
    if (!raw) continue
    if (!/^\d{1,5}$/.test(raw)) return fail(`Jumlah ukuran ${size} berupa bilangan bulat 0 atau lebih.`, 'quantities')
    if (Number(raw) > 0) quantities[size] = Number(raw)
  }
  if (Object.keys(quantities).length === 0) return fail('Isi jumlah minimal satu ukuran.', 'quantities')

  for (let attempt = 0; attempt < 5; attempt++) {
    const now = new Date()
    const prefix = poNumber(now, []).slice(0, -2) // "PO-2610-"
    const existing = await db.select({ number: productionOrders.number }).from(productionOrders).where(like(productionOrders.number, `${prefix}%`))
    const number = poNumber(
      now,
      existing.map((r) => r.number),
    )
    try {
      await db.insert(productionOrders).values({ number, productId, tailorId, quantities, feePerPieceIdr: feePerPiece, dueDate, note })
    } catch (e) {
      if (isUniqueViolation(e)) continue
      throw e
    }
    revalidatePath('/produk', 'layout')
    redirect('/produk/produksi')
  }
  return fail('Nomor PO sedang dipakai orang lain. Coba simpan lagi.')
}

const STALE = 'PO ini sudah berpindah tahap oleh orang lain. Muat ulang halaman untuk melihat tahap terbarunya.'
const change = z.object({ number: z.string().min(1).max(30), from: z.enum(OPEN_STAGES) })

/**
 * One step forward ("Lanjut ke Jahit", from qc "Tandai selesai"), as a conditional update on the stage the page showed: a
 * double click, or a stale page, matches no row the second time and changes nothing. Stock is not touched (tracking only).
 */
export async function advanceOrder(_: OrderState, formData: FormData): Promise<OrderState> {
  await requireStaff(STOCK_ROLES)
  const parsed = change.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fail('Permintaan tidak valid. Muat ulang halaman lalu coba lagi.')
  const { number, from } = parsed.data
  const to = nextStage(from) as PoStage
  const [row] = await db
    .update(productionOrders)
    .set({ stage: to, finishedAt: to === 'done' ? new Date() : null })
    .where(and(eq(productionOrders.number, number), eq(productionOrders.stage, from)))
    .returning({ id: productionOrders.id })
  if (!row) return fail(STALE)
  revalidatePath('/produk', 'layout')
  return { ok: true, message: to === 'done' ? 'PO ditandai selesai.' : 'Tahap PO diperbarui.' }
}

/** "Batalkan PO": cancels an open order, conditional on the stage the page showed. */
export async function cancelOrder(_: OrderState, formData: FormData): Promise<OrderState> {
  await requireStaff(STOCK_ROLES)
  const parsed = change.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return fail('Permintaan tidak valid. Muat ulang halaman lalu coba lagi.')
  const [row] = await db
    .update(productionOrders)
    .set({ stage: 'cancelled' })
    .where(and(eq(productionOrders.number, parsed.data.number), eq(productionOrders.stage, parsed.data.from)))
    .returning({ id: productionOrders.id })
  if (!row) return fail(STALE)
  revalidatePath('/produk', 'layout')
  return { ok: true, message: 'PO dibatalkan.' }
}
