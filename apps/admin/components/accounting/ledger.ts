// Plain bookkeeping arithmetic, kept free of imports so `pnpm exec tsx --test` can run it from the repo root.

export interface JournalLine {
  code: string
  name: string
  debit: number
  credit: number
}

export interface JournalEntry {
  no: string
  date: string
  memo: string
  /** "Otomatis · Midtrans", "Manual · Sekar". */
  source: string
  auto: boolean
  lines: JournalLine[]
}

/** A trial balance row: the account's closing balance on its normal side. */
export type TrialRow = JournalLine

export interface Totals {
  debit: number
  credit: number
}

export const totals = (rows: { debit: number; credit: number }[]): Totals =>
  rows.reduce((t, r) => ({ debit: t.debit + r.debit, credit: t.credit + r.credit }), { debit: 0, credit: 0 })

/** Debit equals credit, and there is something posted. */
export const isBalanced = (t: Totals) => t.debit === t.credit && t.debit > 0

/** PPh final for UMKM: 0,5% of the month's gross turnover, rounded to the rupiah. */
export const PPH_FINAL_RATE = 0.005
export const pphFinal = (grossSales: number) => Math.round(grossSales * PPH_FINAL_RATE)
