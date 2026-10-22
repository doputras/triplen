'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { db, normalizeWhatsapp, partners } from '@triplen/db'
import { and, eq } from 'drizzle-orm'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'

const FIELDS = ['name', 'contactName', 'whatsapp', 'area', 'note'] as const
type Field = (typeof FIELDS)[number]
/** What was typed, sent back with an error so the form keeps it. */
export type PartnerValues = Record<Field, string> & { kind: 'tailor' | 'supplier' }
export type PartnerState = { ok: true; message: string } | { ok: false; error: string; field?: Field; values: PartnerValues } | null

const KIND_LABEL = { tailor: 'penjahit', supplier: 'pemasok' }

const text = (max: number, what: string) =>
  z
    .string()
    .trim()
    .max(max, `${what} maksimal ${max} karakter.`)
    .nullish()
    .transform((v) => v || null)
const input = z.object({
  id: z.uuid().optional(), // present = edit
  kind: z.enum(['tailor', 'supplier']),
  name: z.string().trim().min(1, 'Isi nama mitra.').max(80, 'Nama mitra maksimal 80 karakter.'),
  contactName: text(80, 'Nama kontak'),
  whatsapp: text(30, 'Nomor WhatsApp'),
  area: text(80, 'Area'),
  note: text(300, 'Catatan'),
})

/**
 * Creates a partner (no id: then back to the list) or edits one (id: stays on the page). A partner's kind never changes,
 * because its orders and materials point at it as a tailor or a supplier. The WhatsApp number is stored as 62… digits.
 */
export async function savePartner(_: PartnerState, formData: FormData): Promise<PartnerState> {
  await requireStaff(STOCK_ROLES)
  const raw = Object.fromEntries(formData)
  const typed = Object.fromEntries(FIELDS.map((f) => [f, typeof raw[f] === 'string' ? raw[f] : ''])) as Record<Field, string>
  const values: PartnerValues = { ...typed, kind: raw.kind === 'supplier' ? 'supplier' : 'tailor' }
  const parsed = input.safeParse(raw)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const field = FIELDS.find((f) => f === issue.path[0])
    return { ok: false, error: field ? issue.message : 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.', field, values }
  }
  const { id, kind, whatsapp, ...rest } = parsed.data
  const wa = whatsapp ? normalizeWhatsapp(whatsapp) : null
  if (whatsapp && !wa) {
    return { ok: false, error: 'Nomor WhatsApp tidak valid. Pakai nomor HP Indonesia, misalnya 0812 3456 7890.', field: 'whatsapp', values }
  }

  try {
    if (id) {
      const [row] = await db
        .update(partners)
        .set({ ...rest, whatsapp: wa })
        .where(and(eq(partners.id, id), eq(partners.kind, kind)))
        .returning({ id: partners.id })
      if (!row) return { ok: false, error: 'Mitra ini tidak ditemukan. Muat ulang halaman lalu coba lagi.', values }
    } else {
      await db.insert(partners).values({ ...rest, kind, whatsapp: wa })
    }
  } catch (e) {
    // 23505 = unique_violation: partners_kind_name.
    const code = (e as { code?: string; cause?: { code?: string } }).code ?? (e as { cause?: { code?: string } }).cause?.code
    if (code === '23505') return { ok: false, error: `Sudah ada ${KIND_LABEL[kind]} bernama "${rest.name}". Pakai nama lain, atau buka yang sudah ada.`, field: 'name', values }
    throw e
  }

  revalidatePath('/produk/mitra', 'layout')
  if (!id) redirect('/produk/mitra')
  return { ok: true, message: 'Perubahan tersimpan.' }
}

const toggle = z.object({ id: z.uuid(), active: z.enum(['true', 'false']) })

/** Deactivates a partner or brings it back. Never a delete: production orders and material movements point at it. */
export async function setPartnerActive(formData: FormData): Promise<void> {
  await requireStaff(STOCK_ROLES)
  const parsed = toggle.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return
  await db.update(partners).set({ active: parsed.data.active === 'true' }).where(eq(partners.id, parsed.data.id))
  revalidatePath('/produk/mitra', 'layout')
}
