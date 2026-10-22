// Times are always shown in WIB, the customer's clock, whatever the server's timezone is.
const TZ = 'Asia/Jakarta'
const time = new Intl.DateTimeFormat('id-ID', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
const weekday = new Intl.DateTimeFormat('id-ID', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'short' })
const fullDate = new Intl.DateTimeFormat('id-ID', { timeZone: TZ, day: 'numeric', month: 'short', year: 'numeric' })
const isoDay = new Intl.DateTimeFormat('en-CA', { timeZone: TZ })

const DAY = 24 * 60 * 60_000

/** "14.45" */
export const clock = (d: Date) => time.format(d)

/** "14.45 WIB" */
export const wib = (d: Date) => `${clock(d)} WIB`

/** "19 Okt 2026 · 21.12 WIB" */
export const stamp = (d: Date) => `${fullDate.format(d)} · ${wib(d)}`

/** "hari ini", "besok", or "Selasa, 20 Okt" for anything further out. */
export function dayWord(d: Date, now: Date): string {
  const day = isoDay.format(d)
  if (day === isoDay.format(now)) return 'hari ini'
  if (day === isoDay.format(new Date(now.getTime() + DAY))) return 'besok'
  return weekday.format(d)
}

/** "hari ini 14.45 WIB" */
export const when = (d: Date, now: Date) => `${dayWord(d, now)} ${wib(d)}`

/** "Selasa, 20 Okt · 19.45 WIB" */
export const dayAndTime = (d: Date) => `${weekday.format(d)} · ${wib(d)}`

/** The time left, spoken the way a person would: "14 menit 32 detik", "23 jam 41 menit". */
export function remaining(ms: number): string {
  if (ms <= 0) return 'waktu bayar habis'
  const s = Math.ceil(ms / 1000)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  if (h >= 1) return m ? `${h} jam ${m} menit` : `${h} jam`
  return `${m} menit ${s % 60} detik`
}

/** 15 -> "15 menit", 60 -> "1 jam", 1440 -> "24 jam" */
export const windowLabel = (minutes: number) => (minutes % 60 === 0 ? `${minutes / 60} jam` : `${minutes} menit`)

/** "3901081220457781" -> "3901 0812 2045 7781" */
export const groupDigits = (digits: string) => digits.replace(/(\d{4})(?=\d)/g, '$1 ')
