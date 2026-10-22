'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db, productVariants, stockMovements } from '@triplen/db'
import { and, eq } from 'drizzle-orm'
import { SIZE_ORDER, weightedAverageCost } from '@/components/inventory/stock'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'

export type AdjustState = { ok: true; message: string } | { ok: false; error: string } | null

const blank = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? undefined : v)
const input = z.object({
  productId: z.uuid(),
  size: z.enum(SIZE_ORDER),
  reason: z.enum(['restock', 'adjustment']),
  // restock: units received (1 or more). adjustment: the difference, + or - (not 0).
  quantity: z.coerce.number().int().min(-100_000).max(100_000),
  unitCost: z.preprocess(blank, z.coerce.number().int().min(0).max(100_000_000).optional()),
  note: z.string().trim().max(200).optional(),
})

const BELOW_RESERVED = (reserved: number) =>
  `Stok tidak bisa kurang dari ${reserved}, jumlah yang sedang ditahan pesanan yang belum dibayar. Kurangi selisihnya, atau tunggu pesanan itu selesai.`

/**
 * Receives stock (restock) or corrects it (adjustment): one transaction writes the stock_movements row and the new
 * product_variants.stock under a row lock. A restock with a unit cost moves unitCostIdr to the weighted average.
 * Stock never goes below what is held for unpaid orders (the database check enforces it too).
 */
export async function adjustStock(_: AdjustState, formData: FormData): Promise<AdjustState> {
  await requireStaff(STOCK_ROLES)
  const parsed = input.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Periksa lagi isian: pilih ukuran dan isi jumlah berupa bilangan bulat.' }
  const { productId, size, reason, quantity: delta, unitCost, note } = parsed.data
  if (reason === 'restock' && delta < 1) return { ok: false, error: 'Jumlah barang yang diterima minimal 1.' }
  if (reason === 'adjustment' && delta === 0) return { ok: false, error: 'Isi selisihnya: plus untuk menambah, minus untuk mengurangi.' }

  try {
    const result = await db.transaction(async (tx) => {
      const [v] = await tx
        .select()
        .from(productVariants)
        .where(and(eq(productVariants.productId, productId), eq(productVariants.size, size)))
        .for('update')
      if (!v) return { ok: false as const, error: 'Ukuran ini tidak ditemukan.' }
      const next = v.stock + delta
      if (next < 0) return { ok: false as const, error: `Selisih ini lebih besar dari stok yang ada (${v.stock}). Kurangi selisihnya.` }
      if (next < v.reserved) return { ok: false as const, error: BELOW_RESERVED(v.reserved) }

      const receivedCost = reason === 'restock' ? unitCost : undefined
      const cost = receivedCost === undefined ? v.unitCostIdr : weightedAverageCost(v.stock, v.unitCostIdr, delta, receivedCost)
      await tx.update(productVariants).set({ stock: next, unitCostIdr: cost }).where(eq(productVariants.id, v.id))
      await tx.insert(stockMovements).values({ variantId: v.id, delta, reason, unitCostIdr: receivedCost ?? v.unitCostIdr, note: note || null })
      return { ok: true as const, message: `Stok ${v.sku} sekarang ${next}${cost !== v.unitCostIdr ? `, harga pokok rata-rata Rp ${cost.toLocaleString('id-ID')}` : ''}.` }
    })
    if (result.ok) revalidatePath('/', 'layout') // matrix, KPIs, nav badge
    return result
  } catch (e) {
    // 23514 = check_violation: variants_reserved_valid, if a hold landed between the read and the write.
    const code = (e as { code?: string; cause?: { code?: string } }).code ?? (e as { cause?: { code?: string } }).cause?.code
    if (code === '23514') return { ok: false, error: 'Stok berubah saat disimpan, kemungkinan ada pesanan baru. Muat ulang halaman lalu coba lagi.' }
    throw e
  }
}
