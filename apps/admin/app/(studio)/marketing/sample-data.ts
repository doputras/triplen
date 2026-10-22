// Marketing & Meta Ads sample data, copied from docs/design/screens/admin/Admin-Marketing.dc.html.
// Shown with a "Data contoh" label until the Meta Marketing API, Pixel and Conversions API are connected.

export const AD_ACCOUNT = { name: 'Meta Business', account: '••••4821', lastSync: 'sinkron 5 mnt lalu' }
export const PERIOD = '1–19 Okt 2026'
export const ADS_MANAGER_URL = 'https://adsmanager.facebook.com/'

export const KPIS = [
  { label: 'Biaya iklan', value: 'Rp 9,8 jt', sub: 'dari budget Rp 12 jt' },
  { label: 'Pendapatan dari iklan', value: 'Rp 41,2 jt', sub: 'atribusi 7 hari klik' },
  { label: 'ROAS', value: '4,2×', sub: 'bulan lalu 4,5×' },
  { label: 'Biaya per pembelian', value: 'Rp 32.100', sub: '305 pembelian' },
  { label: 'CTR tautan', value: '1,9%', sub: 'rata-rata akun 1,4%' },
  { label: 'CPM', value: 'Rp 28.400', sub: 'per 1.000 tayangan' },
]

/** Meta Pixel + Conversions API, matched against Midtrans payments. Step rates are worked out from these counts. */
export const FUNNEL = [
  { label: 'Tayangan', count: 345_200 },
  { label: 'Klik ke situs', count: 6_560 },
  { label: 'Tambah ke keranjang', count: 1_120 },
  { label: 'Mulai checkout', count: 486 },
  { label: 'Bayar', count: 305 },
]
export const MATCH_QUALITY = 'Kualitas pencocokan 7,8/10'
export const FUNNEL_NOTE = { where: 'checkout ke bayar', share: '37%', rest: 'Sejak QRIS jadi pilihan utama, angka ini turun dari 46%.' }

/** Spend and ad revenue per week, Rp juta. */
export const WEEKS = [
  { label: 'Mg 1', spend: 2.1, revenue: 8.6 },
  { label: 'Mg 2', spend: 3.4, revenue: 15.2 },
  { label: 'Mg 3', spend: 4.3, revenue: 17.4 },
]

export interface Campaign {
  name: string
  goal: string
  /** Rp per day. */
  budget: number
  /** Rp in the period. */
  spend: number
  results: number
  unit: string
  /** Rp per result. */
  costPerResult: number
  roas: number
  paused?: boolean
}

export const CAMPAIGNS: Campaign[] = [
  { name: 'Rest, refined. · Prospecting', goal: 'Penjualan · Advantage+ audience', budget: 150_000, spend: 2_850_000, results: 84, unit: 'pembelian', costPerResult: 33_900, roas: 4.6 },
  { name: 'Gingham Edit · Formulir lead', goal: 'Leads · formulir instan', budget: 100_000, spend: 1_860_000, results: 251, unit: 'leads', costPerResult: 7_400, roas: 3.1 },
  { name: 'Kado Ibu · Click-to-WhatsApp', goal: 'Pesan · WhatsApp', budget: 75_000, spend: 1_120_000, results: 96, unit: 'chat', costPerResult: 11_700, roas: 2.2, paused: true },
  { name: 'Retargeting · lihat produk 14 hari', goal: 'Penjualan · katalog', budget: 80_000, spend: 1_520_000, results: 71, unit: 'pembelian', costPerResult: 21_400, roas: 6.8 },
  { name: 'Advantage+ Catalog · Semua set', goal: 'Penjualan · katalog dinamis', budget: 130_000, spend: 2_470_000, results: 58, unit: 'pembelian', costPerResult: 42_600, roas: 3.4 },
]

export interface Creative {
  /** A store photo (apps/store/public). One photo per product: a crop (zoom + position) stands in for a different frame. */
  image: string
  zoom?: number
  position?: string
  hook: string
  ctr: string
  roas: string
  top?: boolean
}

export const CREATIVES: Creative[] = [
  { image: '/video/hero-satin-poster.jpg', hook: '"Rest, refined." · video 9 detik', ctr: '2,6%', roas: '5,1×', top: true },
  { image: '/products/sky-gingham-set.jpg', zoom: 1.9, position: '50% 22%', hook: 'Detail ric-rac · carousel', ctr: '2,1%', roas: '4,4×' },
  { image: '/products/plum-satin-set.jpg', hook: 'Plum Satin untuk kado', ctr: '1,7%', roas: '3,8×' },
]

export const AUDIENCES = [
  { name: 'VIP + Loyal (lookalike 1%)', size: '438 orang → 2,1 jt jangkauan', state: 'Tersinkron', tone: 'success' },
  { name: 'Berisiko pergi, 90 hari', size: '86 orang', state: 'Tersinkron', tone: 'success' },
  { name: 'Minta dikabari stok XL', size: '14 orang', state: 'Baru', tone: 'warning' },
  { name: 'Pembeli kado', size: '73 orang', state: 'Belum dipakai', tone: 'neutral' },
] as const
