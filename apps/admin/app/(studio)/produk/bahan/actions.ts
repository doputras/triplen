'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { db, isUuid, materials, partners } from '@triplen/db'
import { and, eq, ne } from 'drizzle-orm'
import { SWATCH_OPTIONS, swatchMode } from '@/components/inventory/materials'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { uploadImage } from '@/lib/storage'

const FIELDS = ['name', 'kind', 'unit', 'swatchKey', 'swatchHex', 'swatchPhoto', 'reorderBelow', 'supplierId', 'note'] as const
type Field = (typeof FIELDS)[number]
export type MaterialState = { ok: true; message: string } | { ok: false; error: string; field?: Field } | null

const input = z.object({
  id: z.uuid().optional(), // present = edit
  name: z.string().trim().min(1, 'Isi nama bahan.').max(80, 'Nama bahan maksimal 80 karakter.'),
  kind: z.enum(['fabric', 'trim', 'accessory'], 'Pilih jenis bahan.'),
  unit: z.enum(['m', 'pcs'], 'Pilih satuan.').optional(), // create only: a material's unit never changes
  swatchMode: z.enum(['none', 'key', 'hex', 'photo']),
  swatchKey: z.string().optional(),
  swatchHex: z.string().optional(),
  // "20", "2,5" or "2.5"; empty or 0 = no threshold. Same numeric(12,2) as on hand.
  reorderBelow: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^\d{1,9}([.,]\d{1,2})?$/.test(v), 'Batas stok berupa angka, misalnya 20 atau 2,5.')
    .transform((v) => {
      const n = Number((v ?? '').replace(',', '.'))
      return n > 0 ? n : null
    }),
  supplierId: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || isUuid(v), 'Pilih pemasok dari daftar.')
    .transform((v) => v || null),
  note: z
    .string()
    .trim()
    .max(300, 'Catatan maksimal 300 karakter.')
    .nullish()
    .transform((v) => v || null),
})

const fail = (error: string, field?: Field) => ({ ok: false, error, field }) as const

/**
 * Creates a material (no id: starts at 0 on hand, then back to the list) or edits one (id: stays on the page). The swatch is
 * one string in three ways: a named key, a #hex colour, or a fabric photo (a new upload, or the one already stored). Stock
 * and cost are not edited here: they change only through movements. The unit is chosen once, because recipes and
 * movements count in it.
 */
export async function saveMaterial(_: MaterialState, formData: FormData): Promise<MaterialState> {
  await requireStaff(STOCK_ROLES)
  const parsed = input.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const field = FIELDS.find((f) => f === issue.path[0])
    return fail(field ? issue.message : 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.', field)
  }
  const { id, unit, swatchMode: mode, swatchKey, swatchHex, ...rest } = parsed.data
  if (!id && !unit) return fail('Pilih satuan.', 'unit')

  const current = id ? await db.query.materials.findFirst({ where: eq(materials.id, id), columns: { supplierId: true, swatch: true } }) : undefined
  if (id && !current) return fail('Bahan ini tidak ditemukan. Muat ulang halaman lalu coba lagi.')

  // Only a supplier; a deactivated one stays allowed for the material that already has it.
  if (rest.supplierId) {
    const supplier = await db.query.partners.findFirst({ where: eq(partners.id, rest.supplierId), columns: { kind: true, active: true } })
    if (supplier?.kind !== 'supplier') return fail('Pemasok tidak ditemukan. Pilih pemasok dari daftar.', 'supplierId')
    if (!supplier.active && rest.supplierId !== current?.supplierId) return fail('Pemasok ini sudah nonaktif. Pilih pemasok lain.', 'supplierId')
  }

  // Look before uploading so a duplicate name does not leave a stray photo in storage; the unique index still has the last word below.
  const nameTaken = fail(`Sudah ada bahan bernama "${rest.name}". Pakai nama lain, atau buka yang sudah ada.`, 'name')
  const clash = await db.query.materials.findFirst({
    where: id ? and(eq(materials.name, rest.name), ne(materials.id, id)) : eq(materials.name, rest.name),
    columns: { id: true },
  })
  if (clash) return nameTaken

  let swatch: string | null = null
  if (mode === 'key') {
    if (!SWATCH_OPTIONS.some((o) => o.key === swatchKey)) return fail('Pilih pola kain dari daftar.', 'swatchKey')
    swatch = swatchKey!
  } else if (mode === 'hex') {
    if (!/^#[0-9a-f]{6}$/i.test(swatchHex ?? '')) return fail('Pilih warna kain.', 'swatchHex')
    swatch = swatchHex!.toLowerCase()
  } else if (mode === 'photo') {
    // An empty file input still arrives as a File of size 0: that means "no new photo", so the stored one stays.
    const entry = formData.get('swatchPhoto')
    if (entry instanceof File && entry.size > 0) {
      try {
        swatch = await uploadImage(entry, 'materials')
      } catch (e) {
        return fail(e instanceof Error ? e.message : 'Foto gagal diunggah. Coba lagi.', 'swatchPhoto')
      }
    } else if (swatchMode(current?.swatch) === 'photo') {
      swatch = current!.swatch
    } else {
      return fail('Pilih foto kain.', 'swatchPhoto')
    }
  }

  try {
    if (id) {
      const [row] = await db
        .update(materials)
        .set({ ...rest, swatch })
        .where(eq(materials.id, id))
        .returning({ id: materials.id })
      if (!row) return fail('Bahan ini tidak ditemukan. Muat ulang halaman lalu coba lagi.')
    } else {
      await db.insert(materials).values({ ...rest, unit: unit!, swatch })
    }
  } catch (e) {
    // 23505 = unique_violation: materials_name_unique (two people saving the same name at once).
    const code = (e as { code?: string; cause?: { code?: string } }).code ?? (e as { cause?: { code?: string } }).cause?.code
    if (code === '23505') return nameTaken
    throw e
  }

  revalidatePath('/produk/bahan', 'layout')
  if (!id) redirect('/produk/bahan')
  return { ok: true, message: 'Perubahan tersimpan.' }
}

const toggle = z.object({ id: z.uuid(), active: z.enum(['true', 'false']) })

/** Deactivates a material or brings it back. Never a delete: movements and recipes point at it. */
export async function setMaterialActive(formData: FormData): Promise<void> {
  await requireStaff(STOCK_ROLES)
  const parsed = toggle.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return
  await db.update(materials).set({ active: parsed.data.active === 'true' }).where(eq(materials.id, parsed.data.id))
  revalidatePath('/produk/bahan', 'layout')
}
