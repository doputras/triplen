// Ringkasan sample data, copied from the numbers in docs/design/screens/admin/Admin-Overview.dc.html and
// Admin-Mobile.dc.html. Everything here is shown with a "Data contoh" label until real revenue, ads and
// lead data exist. Real on this screen: the order pipeline, recent orders and best-seller stock.

import type { AdminIconName } from '@/components/admin/AdminIcon'
import type { PillTone } from '@/components/admin/StatusPill'

export interface SampleKpi {
  label: string
  value: string
  delta: { text: string; trend: 'up' | 'down' }
  spark: number[]
}

export const KPIS: SampleKpi[] = [
  { label: 'Pendapatan bersih', value: 'Rp 86,4 jt', delta: { text: '+12% vs Sep', trend: 'up' }, spark: [3, 4, 3.5, 5, 4.6, 6, 6.8] },
  { label: 'Pesanan', value: '274', delta: { text: '+9%', trend: 'up' }, spark: [30, 34, 33, 38, 40, 44, 46] },
  { label: 'Rata-rata keranjang', value: 'Rp 315 rb', delta: { text: '+3%', trend: 'up' }, spark: [300, 305, 302, 309, 312, 311, 315] },
  { label: 'ROAS Meta Ads', value: '4,2×', delta: { text: '−0,3×', trend: 'down' }, spark: [4.6, 4.5, 4.7, 4.4, 4.3, 4.1, 4.2] },
  { label: 'Pelanggan baru', value: '118', delta: { text: '+21%', trend: 'up' }, spark: [10, 12, 14, 15, 17, 20, 22] },
]

/** Daily revenue in Rp juta, 1 to 19 October, and the same days a month earlier. */
export const REVENUE = {
  current: [2.1, 2.8, 3.2, 2.6, 3.9, 4.4, 3.1, 2.9, 3.6, 7.2, 6.1, 4.8, 4.2, 3.8, 4.6, 5.1, 3.9, 5.6, 5.9],
  previous: [1.8, 2.2, 2.9, 2.4, 3.1, 3.5, 2.7, 2.6, 3.0, 5.4, 4.9, 3.6, 3.3, 3.1, 3.4, 3.9, 3.2, 4.1, 4.3],
  peakIndex: 9,
  peakLabel: 'Rp 7,2 jt · gajian',
  yMax: 8,
  yTicks: [0, 2, 4, 6, 8],
  xLabels: [0, 4, 9, 14, 18].map((index) => ({ index, text: `${index + 1} Okt` })),
  subtitle: '1–19 Okt dibanding periode yang sama bulan lalu',
  ariaLabel: 'Grafik pendapatan harian Oktober naik dibanding September, puncak Rp 7,2 juta pada 10 Oktober',
}

export interface SampleChannel {
  name: string
  amount: string
  pct: number
  /** Plum at falling strength: Tailwind fill class. */
  bar: string
}

export const CHANNELS: SampleChannel[] = [
  { name: 'Website', amount: 'Rp 38,9 jt', pct: 45, bar: 'bg-plum' },
  { name: 'Shopee', amount: 'Rp 24,2 jt', pct: 28, bar: 'bg-plum/75' },
  { name: 'WhatsApp', amount: 'Rp 13,8 jt', pct: 16, bar: 'bg-plum/50' },
  { name: 'Tokopedia', amount: 'Rp 9,5 jt', pct: 11, bar: 'bg-plum/30' },
]
export const CHANNEL_NOTE = 'Website naik dari 31% bulan lalu, sejak QRIS jadi metode utama.'

export interface SampleAttention {
  tone: 'danger' | 'warning' | 'info'
  icon: AdminIconName
  strong: string
  rest: string
  action?: string
  href: string
}

export const ATTENTION: SampleAttention[] = [
  { tone: 'danger', icon: 'package-alert', strong: 'Sky Gingham XL habis.', rest: '14 orang minta dikabari.', action: 'Lihat stok', href: '/produk?filter=out' },
  { tone: 'warning', icon: 'clock', strong: '3 leads Meta belum dibalas', rest: 'lebih dari 2 jam.', action: 'Balas sekarang', href: '/leads' },
  { tone: 'info', icon: 'finance', strong: 'Settlement Midtrans Rp 12,3 jt', rest: 'masuk BCA besok. 2 transaksi belum cocok.', href: '/keuangan' },
]

export interface SampleFeedItem {
  text: string
  time: string
  tone: PillTone
}

export const FEED: SampleFeedItem[] = [
  { text: 'Pembayaran QRIS Rp 743.000 diterima · TN-2610-0482', time: '21.12', tone: 'success' },
  { text: 'Lead baru dari Meta: Rina S. · Iklan Gingham Edit', time: '20.58', tone: 'plum' },
  { text: 'VA BCA kedaluwarsa · TN-2610-0471', time: '20.30', tone: 'danger' },
  { text: 'Resi GoSend dibuat untuk 4 pesanan', time: '19.45', tone: 'neutral' },
  { text: 'Kampanye "Rest, refined." mencapai budget harian', time: '18.02', tone: 'warning' },
]

/** The phone Ringkasan: today's revenue card, four tiles and the Meta Ads card. */
export const TODAY = {
  value: 'Rp 5,9 jt',
  delta: '+18%',
  line: '19 pesanan · 3 belum dibayar',
  versus: 'vs Senin lalu',
  current: [8, 12, 10, 20, 18, 30, 26, 38, 34, 46, 42, 52, 50],
  previous: [6, 8, 7, 12, 13, 18, 16, 22, 20, 26, 24, 30, 28],
}

export const MOBILE_TILES = [
  { label: 'Bulan ini', value: 'Rp 86,4 jt' },
  { label: 'ROAS Meta', value: '4,2×' },
  { label: 'Leads baru', value: '9' },
  { label: 'Kas & bank', value: 'Rp 148,6 jt' },
]

export const META_TODAY = {
  spend: 'Rp 468.200 / Rp 535.000',
  spendShare: 0.87,
  results: '14 · 4,6×',
}
