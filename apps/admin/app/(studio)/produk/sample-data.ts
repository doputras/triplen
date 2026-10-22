// Produk & stok sample data, from docs/design/screens/admin/Admin-Inventory.dc.html. Shown with a "Data contoh" label.
// Real on this screen: the size x product matrix, held vs ready-to-sell stock, SKUs, movements and the KPIs built from them.
// "Cukup untuk" and the restock tip use real stock_movements sales of the last 30 days once there are any; until then these apply.

import type { SwatchKey } from '@triplen/ui'

/** Days of cover per product slug. The last two products have no counterpart in the design: placeholders. */
export const SAMPLE_COVER_DAYS: Record<string, number> = {
  'sky-gingham-set': 9,
  'plum-satin-set': 12,
  'cherry-dot-set': 34,
  'sage-gingham-set': 15,
  'blue-stripe-set': 41,
  'rose-paisley-dress': 21,
  'sky-gingham-long-set': 24,
  'sage-gingham-short-set': 18,
}

export const SAMPLE_TIPS: Record<string, string> = {
  'sky-gingham-set': 'XL habis dan 14 orang menunggu. Pesan 30 XL dan 20 L. Kain sky cukup untuk ±16 set, sisanya perlu 54 m lagi.',
  'plum-satin-set': 'L tersisa 2 dengan 1 ditahan. Pesan 15 L dan 10 M sebelum musim kado akhir tahun.',
  'sage-gingham-set': 'S dan XXL di bawah batas. Kain sage tinggal 18 m (±7 set), sudah dipesan lewat PO-2610-02.',
  'rose-paisley-dress': 'M habis sejak 12 Okt. Pesan 15 M; ukuran ini paling laku untuk dress.',
}

export const SEWING = { value: '140 unit', sub: '2 PO ke penjahit' }

export const CHANNEL_SYNC = { channels: ['Website', 'Shopee', 'Tokopedia'], when: '1 mnt lalu' }

export interface SampleProductionOrder {
  no: string
  what: string
  stage: string
  meta: string
  /** Progress per step, 0 to 1. */
  steps: [label: string, progress: number][]
}

export const PRODUCTION_ORDERS: SampleProductionOrder[] = [
  {
    no: 'PO-2610-03',
    what: 'Sky Gingham Set · 80 pcs',
    stage: 'Dijahit',
    meta: 'Penjahit Bu Euis, Cigondewah · estimasi selesai 27 Okt',
    steps: [['Kain', 1], ['Potong', 1], ['Jahit', 0.5], ['QC & label', 0]],
  },
  {
    no: 'PO-2610-02',
    what: 'Sage Gingham Set · 60 pcs',
    stage: 'Menunggu kain',
    meta: 'Kain 160 m dikirim CV Tekstil Sejahtera · tiba 22 Okt',
    steps: [['Kain', 0.5], ['Potong', 0], ['Jahit', 0], ['QC & label', 0]],
  },
]

export interface SampleRawMaterial {
  name: string
  note: string
  quantity: string
  /** Share of a full roll or box, 0 to 1. */
  level: number
  low?: boolean
  swatch: { swatch: SwatchKey } | { color: string }
}

export const RAW_MATERIALS: SampleRawMaterial[] = [
  { name: 'Katun gingham sky', note: 'cukup ±16 set', quantity: '42 m', level: 0.35, swatch: { swatch: 'sky' } },
  { name: 'Katun gingham sage', note: 'cukup ±7 set · 160 m dalam perjalanan', quantity: '18 m', level: 0.15, low: true, swatch: { swatch: 'sage' } },
  { name: 'Satin plum', note: 'cukup ±25 set', quantity: '65 m', level: 0.54, swatch: { swatch: 'satin' } },
  { name: 'Ric-rac merah muda', note: 'trim kerah & saku', quantity: '120 m', level: 0.8, swatch: { color: 'var(--color-fabric-ricrac)' } },
  { name: 'Kancing batok', note: '6 per atasan', quantity: '600 pcs', level: 0.6, swatch: { color: '#8c6a4f' } },
]
