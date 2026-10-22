/** Sizes in selling order. The database enum has the same order. */
export const SIZE_ORDER = ['S', 'M', 'L', 'XL', 'XXL'] as const
export type SizeCode = (typeof SIZE_ORDER)[number]

/** A size with fewer than this many units ready to sell counts as running low. */
export const RESTOCK_BELOW = 3
/** Restock suggestions aim to cover this many days of sales. */
export const COVER_TARGET_DAYS = 30
/** Under this many days of cover the number is drawn as a warning. */
export const COVER_WARN_DAYS = 14

export type StockLevel = 'out' | 'low' | 'ok'

export function stockLevel(available: number): StockLevel {
  return available <= 0 ? 'out' : available < RESTOCK_BELOW ? 'low' : 'ok'
}

/** Tailwind classes for a stock number cell. `lowAs: 'danger'` is the Ringkasan table, which flags anything under the limit in red. */
export function stockCellClass(available: number, lowAs: 'warning' | 'danger' = 'warning'): string {
  const level = stockLevel(available)
  if (level === 'out' || (level === 'low' && lowAs === 'danger')) return 'bg-danger-soft text-danger'
  if (level === 'low') return 'bg-gold-soft text-gold-ink'
  return 'bg-oat text-ink'
}

/** Unit cost after receiving `qty` units at `newCost` on top of `stock` units held at `cost`: a weighted average, rounded. */
export const weightedAverageCost = (stock: number, cost: number, qty: number, newCost: number) => Math.round((stock * cost + qty * newCost) / (stock + qty))
