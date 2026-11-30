'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { collections, db, isUuid, materials, pattern as patternEnum, productMaterials, productVariants, products, stockMovements, type Size } from '@triplen/db'
import { count, eq, inArray, sql } from 'drizzle-orm'
import { CUT_CODES, MAX_PHOTOS, MOTIFS, canRemoveSize, cutFrom, parseRecipeQty, parseSku, variantSku, type CutCode } from '@/components/inventory/catalog-rules'
import { SIZE_ORDER } from '@/components/inventory/stock'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { uploadImage } from '@/lib/storage'

const FIELDS = [
  'name', 'slug', 'number', 'collectionId', 'pattern', 'cut', 'code', 'sizes', 'priceIdr', 'compareAtIdr', 'weightGrams',
  'comfortCool', 'comfortSoft', 'comfortDrape', 'description', 'fabric', 'status',
] as const
type Field = (typeof FIELDS)[number]
export type SetState = { ok: true; message: string } | { ok: false; error: string; field?: Field } | null

const text = (max: number, what: string) => z.string().trim().max(max, `${what} maksimal ${max} karakter.`).default('')
const required = (max: number, empty: string, what: string) => z.string().trim().min(1, empty).max(max, `${what} maksimal ${max} karakter.`)
const comfort = z.enum(['1', '2', '3', '4', '5'], 'Pilih nilai 1 sampai 5.').transform(Number)
const BAD_PRICE = 'Harga berupa bilangan bulat Rupiah lebih dari 0, misalnya 289000.'

// Keys are in form order: the first invalid field is the one the message names.
const input = z
  .object({
    id: z.uuid().optional(), // present = edit
    name: required(60, 'Isi nama set.', 'Nama set'),
    slug: required(60, 'Isi slug.', 'Slug').regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Slug hanya boleh huruf kecil, angka dan tanda hubung, misalnya sky-gingham-set.'),
    number: z.string().trim().regex(/^\d{1,2}$/, 'N° berupa angka satu atau dua digit, misalnya 09.'),
    collectionId: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || isUuid(v), 'Pilih koleksi dari daftar.')
      .transform((v) => v || null),
    pattern: z.enum(patternEnum.enumValues, 'Pilih motif dari daftar.'),
    cut: z.enum(CUT_CODES, 'Pilih potongan dari daftar.').optional(), // create only: locked afterwards
    code: z.string().trim().toUpperCase().regex(/^[A-Z]{4}$/, 'Kode SKU berupa 4 huruf A–Z, misalnya SKYG.').optional(), // create only
    sizes: z
      .array(z.enum(SIZE_ORDER, 'Pilih ukuran dari daftar.'))
      .min(1, 'Pilih minimal satu ukuran.')
      .transform((picked) => SIZE_ORDER.filter((s) => picked.includes(s))),
    priceIdr: z.string().trim().regex(/^\d{1,9}$/, BAD_PRICE).transform(Number).refine((n) => n > 0, BAD_PRICE),
    compareAtIdr: z
      .string()
      .trim()
      .optional()
      .refine((v) => !v || /^\d{1,9}$/.test(v), 'Harga coret berupa bilangan bulat Rupiah, misalnya 349000, atau kosongkan.')
      .transform((v) => (v ? Number(v) : null)),
    weightGrams: z
      .string()
      .trim()
      .regex(/^\d{1,4}$/, 'Berat berupa gram antara 50 dan 5000, misalnya 300.')
      .transform(Number)
      .refine((n) => n >= 50 && n <= 5000, 'Berat berupa gram antara 50 dan 5000, misalnya 300.'),
    isNew: z.string().optional().transform((v) => v !== undefined), // a checkbox is in the form data only when ticked
    isLimited: z.string().optional().transform((v) => v !== undefined),
    comfortCool: comfort,
    comfortSoft: comfort,
    comfortDrape: comfort,
    description: text(400, 'Deskripsi'),
    fabric: text(300, 'Keterangan kain'),
    status: z.enum(['draft', 'active', 'archived'], 'Pilih status set.').default('draft'),
  })
  .refine((d) => d.compareAtIdr === null || d.compareAtIdr > d.priceIdr, { path: ['compareAtIdr'], error: 'Harga coret harus lebih besar dari harga. Kosongkan kalau tidak ada.' })

/** A refusal raised inside a transaction (which rolls it back) with the Bahasa message to show. */
class Refusal extends Error {
  constructor(
    message: string,
    public field?: Field,
  ) {
    super(message)
  }
}

const NO_PHOTO = 'Set belum bisa aktif: tambahkan minimal satu foto dulu. Simpan sebagai draf, lalu jadikan aktif setelah ada foto.'
const NOT_FOUND = 'Set ini tidak ditemukan. Muat ulang halaman lalu coba lagi.'

type Values = Omit<z.output<typeof input>, 'id' | 'cut' | 'code' | 'sizes' | 'status'>

/**
 * Creates a set (no id): the product, then one variant per size at stock 0 with the SKU TN-{kode}-{cut}-{size}, in one
 * transaction. The cut and the kode are locked from here on, because every SKU and the cutLine / inside texts derive from them.
 * The swatch starts as the motif's named swatch, the set lands newest in the store (sortOrder below every other), photos start empty.
 */
async function createSet(values: Values, sizes: Size[], code: string, cut: CutCode, status: 'draft' | 'active' | 'archived') {
  if (status === 'active') throw new Refusal(NO_PHOTO, 'status') // a new set has no photos yet
  const { cutLine, inside } = cutFrom(cut)
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(products)
      .values({
        ...values,
        swatch: MOTIFS.find((m) => m.value === values.pattern)!.swatch,
        cutLine,
        inside,
        images: [],
        status,
        // One less than the lowest sortOrder in use, so a new set lands on top of "Terbaru"; 0 when it is the first.
        sortOrder: sql`coalesce((select min(${products.sortOrder}) from ${products}), 1) - 1`,
      })
      .returning({ id: products.id })
    await tx.insert(productVariants).values(sizes.map((size) => ({ productId: row.id, size, sku: variantSku(code, cut, size) })))
    return row.id
  })
}

/**
 * Updates a set and its sizes in one transaction. The product row is locked against other editors and the variants against
 * stock changes, so a size cannot be removed while an order is reserving it. A size goes only when canRemoveSize says nothing
 * depends on it; a new size gets its variant (stock 0) with the kode and cut read back from the sizes already there.
 * Recipe rows of a removed size are left alone: the recipe editor only offers current sizes, and the rows come back if the size does.
 */
async function updateSet(id: string, values: Values, sizes: Size[], status: 'draft' | 'active' | 'archived') {
  await db.transaction(async (tx) => {
    const [current] = await tx
      .select({ images: products.images, pattern: products.pattern })
      .from(products)
      .where(eq(products.id, id))
      .for('no key update')
    if (!current) throw new Refusal(NOT_FOUND)
    if (status === 'active' && current.images.length === 0) throw new Refusal(NO_PHOTO, 'status') // the form always keeps >= 1 size, so photos are the only gate left

    const variants = await tx.select().from(productVariants).where(eq(productVariants.productId, id)).for('update')
    const gone = variants.filter((v) => !sizes.includes(v.size))
    if (gone.length) {
      const history = await tx
        .select({ variantId: stockMovements.variantId, n: count() })
        .from(stockMovements)
        .where(inArray(stockMovements.variantId, gone.map((v) => v.id)))
        .groupBy(stockMovements.variantId)
      for (const v of gone) {
        const movements = history.find((h) => h.variantId === v.id)?.n ?? 0
        if (canRemoveSize({ stock: v.stock, reserved: v.reserved, movements })) continue
        const why = [v.stock > 0 && 'masih ada stok', v.reserved > 0 && 'ada yang ditahan pesanan', movements > 0 && 'punya riwayat stok'].filter(Boolean)
        throw new Refusal(`Ukuran ${v.size} tidak bisa dihapus: ${why.join(', ')}. Centang lagi ukuran ini.`, 'sizes')
      }
      await tx.delete(productVariants).where(inArray(productVariants.id, gone.map((v) => v.id)))
    }

    const added = sizes.filter((s) => !variants.some((v) => v.size === s))
    if (added.length) {
      const base = variants[0] && parseSku(variants[0].sku)
      if (!base) throw new Refusal('Kode SKU set ini tidak bisa dibaca dari ukuran yang ada, jadi ukuran baru belum bisa dibuat.', 'sizes')
      await tx.insert(productVariants).values(added.map((size) => ({ productId: id, size, sku: variantSku(base.code, base.cut, size) })))
    }

    // A new motif brings its named swatch along; an unchanged one keeps the swatch it has (the seed uses sage and sky for gingham).
    const swatch = values.pattern === current.pattern ? undefined : MOTIFS.find((m) => m.value === values.pattern)!.swatch
    await tx.update(products).set({ ...values, status, ...(swatch && { swatch }) }).where(eq(products.id, id))
  })
}

/**
 * Creates a set (no id: then on to its edit page, where photos and the recipe come next) or edits one (id: stays on the page).
 * Sets are never deleted, only archived, because orders point at them. Aktif needs at least one photo (and the form always
 * keeps at least one size). The store reads these rows per request, so an active set in a live (or no) collection shows there
 * at once, with no revalidation across apps.
 */
export async function saveSet(_: SetState, formData: FormData): Promise<SetState> {
  await requireStaff(STOCK_ROLES)
  const parsed = input.safeParse({ ...Object.fromEntries(formData), sizes: formData.getAll('sizes') })
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const field = FIELDS.find((f) => f === issue.path[0])
    return { ok: false, error: field ? issue.message : 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.', field }
  }
  const { id, cut, code, sizes, status, ...values } = parsed.data
  if (!id && !(cut && code)) return { ok: false, error: 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.' }

  if (values.collectionId) {
    const found = await db.query.collections.findFirst({ where: eq(collections.id, values.collectionId), columns: { id: true } })
    if (!found) return { ok: false, error: 'Koleksi tidak ditemukan. Pilih koleksi dari daftar.', field: 'collectionId' }
  }

  let createdId: string | undefined
  try {
    if (id) await updateSet(id, values, sizes, status)
    else createdId = await createSet(values, sizes, code!, cut!, status)
  } catch (e) {
    if (e instanceof Refusal) return { ok: false, error: e.message, field: e.field }
    // 23505 = unique_violation: products_slug_unique, or product_variants_sku_unique (kode + cut already used by another set).
    const pg = ((e as { cause?: unknown }).cause ?? e) as { code?: string; constraint_name?: string }
    if (pg.code === '23505' && pg.constraint_name?.includes('sku')) {
      return id
        ? { ok: false, error: 'SKU untuk ukuran baru ini sudah dipakai set lain, jadi ukuran itu belum bisa ditambahkan.', field: 'sizes' }
        : { ok: false, error: `Kode SKU ${code} dengan potongan ini sudah dipakai set lain. Pakai kode lain.`, field: 'code' }
    }
    if (pg.code === '23505' && pg.constraint_name?.includes('slug')) return { ok: false, error: `Slug "${values.slug}" sudah dipakai set lain. Pakai slug lain.`, field: 'slug' }
    throw e
  }

  revalidatePath('/produk', 'layout') // the set list and edit page, the collection pages, and the stock page
  if (createdId) redirect(`/produk/set/${createdId}`)
  return { ok: true, message: 'Perubahan tersimpan.' }
}

export type PartState = { ok: true; message: string } | { ok: false; error: string } | null

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0]

/** Runs a change to one set inside a transaction with its product row locked, so two editors cannot overwrite each other. */
function withLockedSet(id: string, change: (tx: Tx, row: { images: string[]; status: string }) => Promise<void>) {
  return db.transaction(async (tx) => {
    const [row] = await tx.select({ images: products.images, status: products.status }).from(products).where(eq(products.id, id)).for('update')
    if (!row) throw new Refusal(NOT_FOUND)
    await change(tx, row)
  })
}

const failure = (e: unknown): PartState => {
  if (e instanceof Refusal) return { ok: false, error: e.message }
  throw e
}

const TOO_MANY = `Satu set maksimal ${MAX_PHOTOS} foto. Hapus satu foto dulu.`
const GONE = 'Foto ini sudah tidak ada. Muat ulang halaman.'

/** Adds one photo (the file field "photo") to the end of the set's photos. The 7th is refused before anything is uploaded. */
export async function addSetPhoto(id: string, _: PartState, formData: FormData): Promise<PartState> {
  await requireStaff(STOCK_ROLES)
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND }
  const entry = formData.get('photo')
  if (!(entry instanceof File) || entry.size === 0) return { ok: false, error: 'Pilih foto dulu.' }
  const current = await db.query.products.findFirst({ where: eq(products.id, id), columns: { images: true } })
  if (!current) return { ok: false, error: NOT_FOUND }
  if (current.images.length >= MAX_PHOTOS) return { ok: false, error: TOO_MANY }

  let url: string
  try {
    url = await uploadImage(entry, 'products')
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Foto gagal diunggah. Coba lagi.' }
  }
  try {
    await withLockedSet(id, async (tx, row) => {
      if (row.images.length >= MAX_PHOTOS) throw new Refusal(TOO_MANY) // another editor filled the last slot meanwhile
      await tx.update(products).set({ images: [...row.images, url] }).where(eq(products.id, id))
    })
  } catch (e) {
    return failure(e)
  }
  revalidatePath('/produk', 'layout')
  return { ok: true, message: 'Foto ditambahkan.' }
}

/** Moves a photo (found by its URL, not its position, so a stale page cannot move the wrong one) one place up or down. */
export async function moveSetPhoto(id: string, url: string, dir: 'up' | 'down'): Promise<PartState> {
  await requireStaff(STOCK_ROLES)
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND }
  try {
    await withLockedSet(id, async (tx, row) => {
      const from = row.images.indexOf(url)
      if (from < 0) throw new Refusal(GONE)
      const to = dir === 'up' ? from - 1 : from + 1
      if (to < 0 || to >= row.images.length) return
      const next = [...row.images]
      ;[next[from], next[to]] = [next[to], next[from]]
      await tx.update(products).set({ images: next }).where(eq(products.id, id))
    })
  } catch (e) {
    return failure(e)
  }
  revalidatePath('/produk', 'layout')
  return { ok: true, message: 'Urutan foto diubah.' }
}

/** Removes a photo. The last photo of an Aktif set stays: staff switch the set to Draf first. */
export async function removeSetPhoto(id: string, url: string): Promise<PartState> {
  await requireStaff(STOCK_ROLES)
  if (!isUuid(id)) return { ok: false, error: NOT_FOUND }
  try {
    await withLockedSet(id, async (tx, row) => {
      if (!row.images.includes(url)) throw new Refusal(GONE)
      if (row.status === 'active' && row.images.length === 1) {
        throw new Refusal('Ini foto terakhir set yang aktif, jadi belum bisa dihapus. Ubah status set ke Draf dulu, lalu hapus fotonya.')
      }
      await tx.update(products).set({ images: row.images.filter((u) => u !== url) }).where(eq(products.id, id))
    })
  } catch (e) {
    return failure(e)
  }
  revalidatePath('/produk', 'layout')
  return { ok: true, message: 'Foto dihapus.' }
}

const recipeInput = z.object({
  rows: z.array(z.object({ materialId: z.uuid(), quantities: z.record(z.string(), z.string().max(12)) })).max(40),
  mainId: z.uuid().nullable(),
})

/**
 * Replaces the set's whole recipe (delete + insert, one transaction, product row locked), so rows left over from sizes the
 * set no longer offers disappear. An empty cell = the size does not use the material. Only a fabric can be the kain utama;
 * its rows are inserted with isMain for every size it has a quantity for.
 */
export async function saveRecipe(id: string, recipe: z.input<typeof recipeInput>): Promise<PartState> {
  await requireStaff(STOCK_ROLES)
  const parsed = recipeInput.safeParse(recipe)
  if (!isUuid(id) || !parsed.success) return { ok: false, error: 'Permintaan tidak valid. Muat ulang halaman lalu coba lagi.' }
  const { rows, mainId } = parsed.data
  if (new Set(rows.map((r) => r.materialId)).size !== rows.length) return { ok: false, error: 'Satu bahan hanya boleh muncul sekali di resep.' }
  if (mainId && !rows.some((r) => r.materialId === mainId)) return { ok: false, error: 'Kain utama harus salah satu bahan di resep.' }

  try {
    await db.transaction(async (tx) => {
      const [product] = await tx.select({ id: products.id }).from(products).where(eq(products.id, id)).for('update')
      if (!product) throw new Refusal(NOT_FOUND)
      const offered = (await tx.select({ size: productVariants.size }).from(productVariants).where(eq(productVariants.productId, id))).map((v) => v.size)
      const mats = rows.length
        ? await tx.select({ id: materials.id, name: materials.name, kind: materials.kind }).from(materials).where(inArray(materials.id, rows.map((r) => r.materialId)))
        : []

      const values: (typeof productMaterials.$inferInsert)[] = []
      for (const r of rows) {
        const mat = mats.find((m) => m.id === r.materialId)
        if (!mat) throw new Refusal('Salah satu bahan tidak ditemukan. Muat ulang halaman lalu coba lagi.')
        if (mat.id === mainId && mat.kind !== 'fabric') throw new Refusal(`${mat.name} bukan kain, jadi tidak bisa jadi kain utama.`)
        let used = 0
        for (const size of offered) {
          const n = parseRecipeQty(r.quantities[size] ?? '')
          if (n === null) continue
          if (Number.isNaN(n)) throw new Refusal(`Jumlah ${mat.name} ukuran ${size} berupa angka lebih dari 0 dengan maksimal 3 desimal, misalnya 2,4.`)
          values.push({ productId: id, materialId: mat.id, size, quantity: n, isMain: mat.id === mainId })
          used++
        }
        if (!used) throw new Refusal(`Isi jumlah ${mat.name} untuk minimal satu ukuran, atau hapus barisnya.`)
      }

      await tx.delete(productMaterials).where(eq(productMaterials.productId, id))
      if (values.length) await tx.insert(productMaterials).values(values)
    })
  } catch (e) {
    return failure(e)
  }
  revalidatePath('/produk', 'layout') // the Bahan list's coverage reads these recipes
  return { ok: true, message: 'Resep tersimpan.' }
}
