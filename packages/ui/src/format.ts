/** Rupiah with Indonesian grouping: 289000 -> "Rp 289.000". */
export function formatIDR(n: number): string {
  return 'Rp ' + Math.round(n).toLocaleString('id-ID')
}
