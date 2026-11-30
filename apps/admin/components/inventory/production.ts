// Pure production-order rules (no I/O), shared by the Produksi pages, the form and its actions.
import type { SizeCode } from './stock'

export type PoStage = 'fabric' | 'cutting' | 'sewing' | 'qc' | 'done' | 'cancelled'
export type Quantities = Partial<Record<SizeCode, number>>

/** The open stages in order, with the step label each shows in the 4-step bar: Kain, Potong, Jahit, QC & label. */
export const OPEN_STAGES = ['fabric', 'cutting', 'sewing', 'qc'] as const
export const STEP_LABEL = { fabric: 'Kain', cutting: 'Potong', sewing: 'Jahit', qc: 'QC & label' } as const
export const STAGE_LABEL = { ...STEP_LABEL, done: 'Selesai', cancelled: 'Dibatalkan' } as const

/** The stage after `stage`, or null when it is done or cancelled. From qc the next stage is done ("Tandai selesai"). */
export function nextStage(stage: PoStage): PoStage | null {
  const i = OPEN_STAGES.indexOf(stage as (typeof OPEN_STAGES)[number])
  return i < 0 ? null : (OPEN_STAGES[i + 1] ?? 'done')
}

/**
 * Progress of the 4 steps: before the current one 1, the current one 0.5, later ones 0; done is all 1.
 * Cancelled is all 0: the order stopped, so no step shows as done (its pill says "Dibatalkan").
 */
export function stageProgress(stage: PoStage): [number, number, number, number] {
  if (stage === 'done') return [1, 1, 1, 1]
  const at = OPEN_STAGES.indexOf(stage as (typeof OPEN_STAGES)[number])
  return OPEN_STAGES.map((_, i) => (i < at ? 1 : i === at ? 0.5 : 0)) as [number, number, number, number]
}

/**
 * "PO-2610-03": YYMM of `date` in WIB (UTC+7), then the next sequence within that month, from the numbers that already
 * exist (any month; only this month's count).
 */
export function poNumber(date: Date, existing: readonly string[]): string {
  const wib = new Date(date.getTime() + 7 * 3600_000)
  const prefix = `PO-${String(wib.getUTCFullYear() % 100).padStart(2, '0')}${String(wib.getUTCMonth() + 1).padStart(2, '0')}-`
  const max = existing.reduce((m, n) => {
    const seq = n.startsWith(prefix) && /^\d+$/.test(n.slice(prefix.length)) ? Number(n.slice(prefix.length)) : 0
    return Math.max(m, seq)
  }, 0)
  return `${prefix}${String(max + 1).padStart(2, '0')}`
}

export const totalPieces = (quantities: Quantities): number => Object.values(quantities).reduce((n, q) => n + (q ?? 0), 0)

/** One recipe row: how much of a material one piece of `size` uses. */
export type RecipeRow = { materialId: string; size: string; quantity: number }

/** Per material, Σ (pieces of the size × recipe quantity of that size). Rounded to 3 decimals, the recipe's precision. */
export function materialNeeds(quantities: Quantities, recipe: readonly RecipeRow[]): { materialId: string; needed: number }[] {
  const needs = new Map<string, number>()
  for (const r of recipe) {
    const pieces = quantities[r.size as SizeCode] ?? 0
    if (pieces > 0) needs.set(r.materialId, (needs.get(r.materialId) ?? 0) + pieces * r.quantity)
  }
  return [...needs].map(([materialId, needed]) => ({ materialId, needed: Math.round(needed * 1000) / 1000 }))
}
