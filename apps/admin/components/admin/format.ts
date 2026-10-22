const TIMEZONE = 'Asia/Jakarta'
const num = (n: number, maxDigits: number) => n.toLocaleString('id-ID', { maximumFractionDigits: maxDigits })

/** Compact Rupiah for cards and charts: 12400000 -> "Rp 12,4 jt", 315000 -> "Rp 315 rb", 1250000000 -> "Rp 1,3 M". */
export function formatIDRShort(n: number, digits = 1): string {
  const abs = Math.abs(n)
  const sign = n < 0 ? '−' : ''
  if (abs >= 1e9) return `${sign}Rp ${num(abs / 1e9, digits)} M`
  if (abs >= 1e6) return `${sign}Rp ${num(abs / 1e6, digits)} jt`
  if (abs >= 1e3) return `${sign}Rp ${num(abs / 1e3, abs >= 1e5 ? 0 : digits)} rb`
  return `${sign}Rp ${num(abs, 0)}`
}

export type DateStyle = 'long' | 'medium' | 'short' | 'time' | 'datetime'

const DATE: Record<'long' | 'medium' | 'short', Intl.DateTimeFormatOptions> = {
  long: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, // Selasa, 20 Oktober 2026
  medium: { day: 'numeric', month: 'short', year: 'numeric' }, // 20 Okt 2026
  short: { day: 'numeric', month: 'short' }, // 20 Okt
}
const TIME: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } // 21.12

/** Dates and times in Bahasa Indonesia, always in WIB (the shop's clock). 'datetime' -> "20 Okt · 21.12". */
export function formatDateID(value: Date | string | number, style: DateStyle = 'medium'): string {
  const date = new Date(value)
  const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('id-ID', { timeZone: TIMEZONE, ...o }).format(date)
  if (style === 'time') return fmt(TIME)
  if (style === 'datetime') return `${fmt(DATE.short)} · ${fmt(TIME)}`
  return fmt(DATE[style])
}

/** Integer with Indonesian grouping: 1284 -> "1.284". */
export const formatNumber = (n: number) => num(n, 0)

/** Local-format phone from a 62-prefixed WhatsApp number: 6281200000000 -> "0812-0000-0000". */
export function formatPhone(whatsapp: string): string {
  const local = whatsapp.startsWith('62') ? whatsapp.slice(2) : whatsapp.replace(/^0/, '')
  return `0${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`
}

/** The first moment of the current month in WIB, as a Date (WIB is UTC+7 all year). */
export function startOfMonthWIB(now = new Date()): Date {
  const wib = new Date(now.getTime() + 7 * 3_600_000)
  return new Date(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), 1) - 7 * 3_600_000)
}

/** "Selamat pagi" / "siang" / "sore" / "malam" for the hour in WIB. */
export function greetingID(now = new Date()): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: TIMEZONE, hour: '2-digit', hourCycle: 'h23' }).format(now))
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
}
