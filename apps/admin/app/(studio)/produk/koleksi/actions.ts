'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { collections, db } from '@triplen/db'
import { and, eq, ne, sql } from 'drizzle-orm'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { uploadImage } from '@/lib/storage'

const FIELDS = ['name', 'slug', 'number', 'eyebrow', 'headline', 'headlineAccent', 'blurb', 'ctaLabel', 'status', 'sortOrder', 'image'] as const
type Field = (typeof FIELDS)[number]
export type CollectionState = { ok: true; message: string } | { ok: false; error: string; field?: Field } | null

const text = (max: number, what: string) =>
  z
    .string()
    .trim()
    .max(max, `${what} maksimal ${max} karakter.`)
    .nullish()
    .transform((v) => v || null)
const required = (max: number, empty: string, what: string) => z.string().trim().min(1, empty).max(max, `${what} maksimal ${max} karakter.`)

const input = z.object({
  id: z.uuid().optional(), // present = edit
  name: required(60, 'Isi nama koleksi.', 'Nama koleksi'),
  slug: required(60, 'Isi slug.', 'Slug').regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug hanya boleh huruf kecil, angka dan tanda hubung, misalnya edisi-musim-hujan.'),
  number: z.string().trim().regex(/^\d{1,2}$/, 'N° berupa angka satu atau dua digit, misalnya 04.'),
  eyebrow: required(60, 'Isi baris pembuka.', 'Baris pembuka'),
  headline: required(80, 'Isi judul banner.', 'Judul banner'),
  headlineAccent: text(40, 'Kata miring'),
  blurb: text(160, 'Deskripsi singkat'),
  ctaLabel: required(30, 'Isi teks tombol.', 'Teks tombol'),
  status: z.enum(['draft', 'live'], 'Pilih status koleksi.'),
  sortOrder: z.string().trim().regex(/^-?\d{1,6}$/, 'Urutan berupa bilangan bulat, misalnya 0 atau -1.').optional(), // edit only
})

/**
 * Creates a collection (no id: it lands on top of the store, then back to the list) or edits one (id: stays on the page).
 * The banner is required on create and kept on edit unless a new photo comes with the form. There is no delete: a
 * collection that should go away is switched to draft. The store reads these rows per request, so a live collection
 * with an active set appears there at once and a draft hides it (and its sets), with no revalidation across apps.
 */
export async function saveCollection(_: CollectionState, formData: FormData): Promise<CollectionState> {
  await requireStaff(STOCK_ROLES)
  const parsed = input.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const field = FIELDS.find((f) => f === issue.path[0])
    return { ok: false, error: field ? issue.message : 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.', field }
  }
  const { id, number, sortOrder, ...rest } = parsed.data
  const slugTaken = { ok: false, error: `Slug "${rest.slug}" sudah dipakai koleksi lain. Pakai slug lain.`, field: 'slug' } as const

  // An empty file input still arrives as a File of size 0: that means "no new photo".
  const entry = formData.get('image')
  const photo = entry instanceof File && entry.size > 0 ? entry : null
  if (!id && !photo) return { ok: false, error: 'Pilih foto banner.', field: 'image' }

  // Look before uploading so a slug typo does not leave a stray photo in storage; the unique index still has the last word below.
  const clash = await db.query.collections.findFirst({
    where: id ? and(eq(collections.slug, rest.slug), ne(collections.id, id)) : eq(collections.slug, rest.slug),
    columns: { id: true },
  })
  if (clash) return slugTaken

  let image: string | undefined
  if (photo) {
    try {
      image = await uploadImage(photo, 'collections')
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Foto gagal diunggah. Coba lagi.', field: 'image' }
    }
  }

  const values = { ...rest, number: number.padStart(2, '0') }
  try {
    if (id) {
      const [row] = await db
        .update(collections)
        .set({ ...values, ...(image && { image }), ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) }) })
        .where(eq(collections.id, id))
        .returning({ id: collections.id })
      if (!row) return { ok: false, error: 'Koleksi ini tidak ditemukan. Muat ulang halaman lalu coba lagi.' }
    } else {
      // One more than the lowest sortOrder in use, so a new collection lands on top; 0 when it is the first.
      await db.insert(collections).values({
        ...values,
        image: image!,
        sortOrder: sql`coalesce((select min(${collections.sortOrder}) from ${collections}), 1) - 1`,
      })
    }
  } catch (e) {
    // 23505 = unique_violation: collections_slug_unique (two people saving the same slug at once).
    const code = (e as { code?: string; cause?: { code?: string } }).code ?? (e as { cause?: { code?: string } }).cause?.code
    if (code === '23505') return slugTaken
    throw e
  }

  revalidatePath('/produk/koleksi', 'layout')
  if (!id) redirect('/produk/koleksi')
  return { ok: true, message: 'Perubahan tersimpan.' }
}
