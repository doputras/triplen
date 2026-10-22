'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { db, orders } from '@triplen/db'
import { and, eq } from 'drizzle-orm'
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
