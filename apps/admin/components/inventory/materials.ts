// Pure material rules (no I/O, no server-only import), shared by the Bahan list, the material form and its action.
import type { SwatchKey } from '@triplen/ui'

/** One recipe row of a material: how much one piece of `size` uses, in the material's unit. */
export type Usage = { size: string; quantity: number }

/**
 * How many more sets the stock covers: ⌊onHand ÷ u⌋, u = the size-M quantity averaged over the active sets that use the
 * material (all sizes averaged when no M row exists). Null with no recipe.
 * ponytail: a heuristic, not a forecast; switch to a per-PO forecast if it misleads.
 */
export function coverageSets(onHand: number, usages: Usage[]): number | null {
  const m = usages.filter((u) => u.size === 'M')
  const rows = m.length ? m : usages
  const u = rows.reduce((n, r) => n + r.quantity, 0) / rows.length
  if (!(u > 0)) return null // also catches no rows (NaN)
  return Math.floor(onHand / u + 1e-9) // the epsilon keeps 0,3 ÷ 0,1 at 3 instead of 2,999…
}

/** Stock level for the bar: onHand ÷ (3 × reorderBelow), at most 1. Null when there is no threshold. */
export function level(onHand: number, reorderBelow: number | null): number | null {
  return reorderBelow && reorderBelow > 0 ? Math.min(1, onHand / (3 * reorderBelow)) : null
}

/** "Menipis": at or below the reorder threshold. Without a threshold nothing is low. */
export const isLow = (onHand: number, reorderBelow: number | null): boolean => !!reorderBelow && reorderBelow > 0 && onHand <= reorderBelow

const qty = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 })
/** "42 m", "2,5 m", "1.200 pcs". */
export const formatQty = (n: number, unit: 'm' | 'pcs') => `${qty.format(n)} ${unit}`

export const KIND_LABEL = { fabric: 'Kain', trim: 'Trim', accessory: 'Aksesori' } as const

/** The named swatches a material can use (the keys of SWATCHES in @triplen/ui, minus the store's "all" chip). */
export const SWATCH_OPTIONS = [
  { key: 'sky', label: 'Gingham biru langit' },
  { key: 'sage', label: 'Gingham sage' },
  { key: 'dot', label: 'Polkadot merah' },
  { key: 'stripe', label: 'Garis biru' },
  { key: 'satin', label: 'Satin plum' },
  { key: 'paisley', label: 'Paisley merah muda' },
] as const satisfies readonly { key: SwatchKey; label: string }[]

export type SwatchMode = 'none' | 'key' | 'hex' | 'photo'

/** Which of the three ways a stored swatch was set: a named key, a #hex colour, or (anything else) a fabric photo URL. */
export function swatchMode(value: string | null | undefined): SwatchMode {
  if (!value) return 'none'
  if (SWATCH_OPTIONS.some((o) => o.key === value)) return 'key'
  return value.startsWith('#') ? 'hex' : 'photo'
}

/** The ledger's kinds as staff read them: the three actions on the material page, and "Retur" (recorded elsewhere, only listed here). */
export const MOVEMENT_LABEL = { purchase: 'Terima bahan', production: 'Kirim ke penjahit', adjustment: 'Stok opname', return: 'Retur' } as const

/** "+50 m" / "−70 m" (a real minus sign): a movement's signed quantity. */
export const formatDelta = (delta: number, unit: 'm' | 'pcs') => `${delta > 0 ? '+' : '−'}${formatQty(Math.abs(delta), unit)}`

/**
 * What staff typed as a quantity: "12", "2,5" or "2.5" (Indonesian comma decimals), at most 2 decimals and 7 digits before
 * them. With `signed`, a leading "-", "−" or "+" is allowed. Null for anything else, including "1.200" (thousands dots are
 * ambiguous with decimals) and a third decimal.
 */
export function parseQuantity(text: string, signed = false): number | null {
  const m = /^([+-]?)(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(text.trim().replace('−', '-'))
  if (!m || (m[1] && !signed)) return null
  const n = Number(`${m[2]}.${m[3] ?? 0}`)
  return m[1] === '-' ? -n : n
}
