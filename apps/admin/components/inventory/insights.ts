import { COVER_TARGET_DAYS, COVER_WARN_DAYS, RESTOCK_BELOW, type SizeCode } from './stock'

/** What the matrix needs to know about one size. */
export interface SizeStock {
  size: SizeCode
  available: number
  /** Units sold in the last 30 days (from stock_movements). */
  sold30: number
}

/** Days the ready-to-sell stock lasts at the last 30 days' pace. Null when nothing sold in that time. */
export function coverDays(available: number, sold30: number): number | null {
  return sold30 > 0 ? Math.floor(available / (sold30 / 30)) : null
}

const MIN_BATCH = 6 // ponytail: a size that is low but never sold still gets a small batch suggested

/** Sizes to reorder, with how many, so each lasts COVER_TARGET_DAYS at its recent pace. Empty when nothing is low. */
export function restockPlan(sizes: SizeStock[]): { size: SizeCode; qty: number; available: number }[] {
  return sizes
    .map((s) => {
      const cover = coverDays(s.available, s.sold30)
      const low = s.available < RESTOCK_BELOW || (cover !== null && cover < COVER_WARN_DAYS)
      const wanted = Math.ceil((s.sold30 / 30) * COVER_TARGET_DAYS) - s.available
      return { size: s.size, available: s.available, qty: low ? Math.max(wanted, MIN_BATCH) : 0 }
    })
    .filter((s) => s.qty > 0)
}

const joinID = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(', ')} dan ${parts.at(-1)}` : (parts[0] ?? ''))

/** "XL habis, L tersisa 2. Pesan 12 XL dan 6 L supaya cukup 30 hari." */
export function restockTip(plan: ReturnType<typeof restockPlan>): string {
  const state = plan.map((p) => (p.available === 0 ? `${p.size} habis` : `${p.size} tersisa ${p.available}`))
  return `${joinID(state)}. Pesan ${joinID(plan.map((p) => `${p.qty} ${p.size}`))} supaya cukup ${COVER_TARGET_DAYS} hari.`
}
