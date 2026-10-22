/** Rupiah in millions with one decimal, for statements where every line is read in juta: 3000000 -> "Rp 3,0 jt", -900000 -> "−Rp 0,9 jt". */
export function formatJuta(n: number): string {
  return `${n < 0 ? '−' : ''}Rp ${(Math.abs(n) / 1e6).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} jt`
}
