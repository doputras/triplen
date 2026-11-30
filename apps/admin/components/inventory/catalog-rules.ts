// Pure catalog rules shared by the collection and set forms (no I/O, no server-only import, so client forms and node:test can use them).

/** "Edisi Musim Hujan" -> "edisi-musim-hujan": lowercase ASCII, hyphen-separated, no leading or trailing hyphen. */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // accents fold to their base letter
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * A 4-letter SKU code suggested from a set name: the first 3 letters of the first word plus the first letter of the second
 * ("Sky Gingham" -> SKYG), or the first 4 letters of a single word. A-Z only, padded with X when short; "" when the name
 * has no letters yet. Only a suggestion: staff can edit it.
 */
export function skuCode(name: string): string {
  const words = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean)
  if (words.length === 0) return ''
  const [first, second] = words
  return (second ? first.slice(0, 3) + second[0] : first.slice(0, 4)).padEnd(4, 'X')
}

/** The five cuts: the SKU cut code, the eyebrow line on the store ("cutLine") and the "inside" line, exactly as the seed has them. */
export const CUTS = {
  SSSL: { cutLine: 'Short Sleeve · Short Legs', inside: 'Atasan lengan pendek + celana pendek', label: 'Lengan pendek, celana pendek' },
  SSLL: { cutLine: 'Short Sleeve · Long Legs', inside: 'Atasan lengan pendek + celana panjang', label: 'Lengan pendek, celana panjang' },
  LSSL: { cutLine: 'Long Sleeve · Short Legs', inside: 'Atasan lengan panjang + celana pendek', label: 'Lengan panjang, celana pendek' },
  LSLL: { cutLine: 'Long Sleeve · Long Legs', inside: 'Atasan lengan panjang + celana panjang', label: 'Lengan panjang, celana panjang' },
  DRSS: { cutLine: 'Sleep Dress', inside: 'Satu dress tidur', label: 'Dress tidur' },
} as const
export type CutCode = keyof typeof CUTS
export const CUT_CODES = Object.keys(CUTS) as CutCode[]

export function cutFrom(cut: CutCode): { code: CutCode; cutLine: string; inside: string } {
  return { code: cut, cutLine: CUTS[cut].cutLine, inside: CUTS[cut].inside }
}

/** The 5 store filters (products.pattern) and the named swatch a new set of that motif starts with (products.swatch). */
export const MOTIFS = [
  { value: 'gingham', label: 'Gingham', swatch: 'sky' },
  { value: 'dot', label: 'Polkadot', swatch: 'dot' },
  { value: 'stripe', label: 'Garis', swatch: 'stripe' },
  { value: 'satin', label: 'Satin', swatch: 'satin' },
  { value: 'dress', label: 'Dress', swatch: 'paisley' },
] as const
export type Motif = (typeof MOTIFS)[number]['value']

/** The variant SKU: TN-{kode}-{cut}-{size}. */
export const variantSku = (code: string, cut: CutCode, size: string) => `TN-${code}-${cut}-${size}`

/** The kode and cut a variant SKU was built from (a set stores neither, only its variants' SKUs), or undefined for a SKU of another shape. */
export function parseSku(sku: string): { code: string; cut: CutCode } | undefined {
  const m = /^TN-([A-Z]{4})-([A-Z]{4})-[A-Z]+$/.exec(sku)
  return m && m[2] in CUTS ? { code: m[1], cut: m[2] as CutCode } : undefined
}

/** The next free edition N° from the numbers in use: highest + 1, two digits ("09"). Non-numeric leftovers are ignored. */
export function nextNumber(existing: string[]): string {
  const highest = Math.max(0, ...existing.map((n) => parseInt(n, 10)).filter(Number.isFinite))
  return String(highest + 1).padStart(2, '0')
}

/** A size can go only while nothing depends on it: no units on hand, none held by an unpaid order, and no stock history. */
export const canRemoveSize = ({ stock, reserved, movements }: { stock: number; reserved: number; movements: number }) =>
  stock === 0 && reserved === 0 && movements === 0

/** How a set's status reads in the Studio (pill word and tone). */
export const SET_STATUS = { active: { label: 'Aktif', tone: 'success' }, draft: { label: 'Draf', tone: 'neutral' }, archived: { label: 'Diarsipkan', tone: 'neutral' } } as const

export const MAX_PHOTOS = 6

/**
 * A recipe quantity as typed: "2", "2,4" or "2.45", at most 3 decimals. Empty = this size does not use the material (null).
 * NaN for anything else, or 0 (a used size needs a quantity above 0).
 */
export function parseRecipeQty(text: string): number | null {
  const t = text.trim()
  if (t === '') return null
  const m = /^(\d{1,6})(?:[.,](\d{1,3}))?$/.exec(t)
  const n = m ? Number(`${m[1]}.${m[2] ?? 0}`) : NaN
  return n > 0 ? n : NaN
}
