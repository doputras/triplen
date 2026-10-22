// Keuangan sample data, copied from docs/design/screens/admin/Admin-Finance.dc.html.
// Shown with a "Data contoh" label until bank statements, expenses and Midtrans settlements are synced.
// Real on this screen: the Midtrans reconciliation lists `payments` rows once any exist (see data.ts).

import type { ReconRow } from '@/components/finance/ReconciliationTable'
import type { PillTone } from '@/components/admin/StatusPill'
import { pphFinal } from '@/components/accounting/ledger'

export const CASH = { bca: 121_400_000, midtrans: 27_200_000 }
export const RECEIVABLES = { shopee: 11_600_000, tokopedia: 6_600_000 }
export const AVG_COGS_PER_SET = 136_000

/** Weekly cash flow, Rp juta: money in, money out, and the closing balance of each week (the last equals CASH.bca + CASH.midtrans). */
export const CASH_FLOW = {
  labels: ['31 Agu', '7 Sep', '14 Sep', '21 Sep', '28 Sep', '5 Okt', '12 Okt', '19 Okt'],
  inflow: [14.2, 16.8, 15.1, 19.6, 18.4, 22.9, 24.1, 21.7],
  outflow: [11.6, 12.9, 14.8, 13.2, 15.6, 14.1, 18.9, 13.7],
  balance: [96.0, 100.6, 100.9, 107.3, 110.1, 118.9, 124.1, 148.6],
}

// Profit and loss, month to date, in Rp. Subtotals and the net profit are worked out from these lines.
export const REVENUE = 86_400_000
const COGS = 37_200_000
const ADS = 9_800_000
const SALARY = 10_500_000
const RENT = 3_000_000
const PACKAGING = 2_400_000
const CONTENT = 1_500_000
const GATEWAY = 900_000
const MISC = 600_000
const OPEX = [
  { label: 'Iklan Meta', amount: ADS },
  { label: 'Gaji & honor', amount: SALARY },
  { label: 'Sewa studio', amount: RENT },
  { label: 'Kemasan & kado', amount: PACKAGING },
  { label: 'Foto & konten', amount: CONTENT },
  { label: 'Biaya gateway', amount: GATEWAY },
  { label: 'Lain-lain', amount: MISC },
  { label: 'PPh final UMKM 0,5%', amount: pphFinal(REVENUE) },
]

export interface PlRow {
  label: string
  /** Costs are negative. */
  amount: number
  kind?: 'sub' | 'total'
}

export const GROSS_PROFIT = REVENUE - COGS
export const NET_PROFIT = GROSS_PROFIT - OPEX.reduce((n, o) => n + o.amount, 0)

export const PL_ROWS: PlRow[] = [
  { label: 'Pendapatan bersih', amount: REVENUE, kind: 'sub' },
  { label: 'Harga pokok (HPP)', amount: -COGS },
  { label: 'Laba kotor', amount: GROSS_PROFIT, kind: 'sub' },
  ...OPEX.map((o) => ({ label: o.label, amount: -o.amount })),
  { label: 'Laba bersih', amount: NET_PROFIT, kind: 'total' },
]

export interface Expense {
  label: string
  amount: number
  /** Background class for the bar segment and its legend dot: plum fading out, then gold and a neutral. */
  swatch: string
}

export const EXPENSES: Expense[] = [
  { label: 'HPP / produksi', amount: COGS, swatch: 'bg-plum-deep' },
  { label: 'Gaji & honor', amount: SALARY, swatch: 'bg-plum' },
  { label: 'Iklan Meta', amount: ADS, swatch: 'bg-plum/70' },
  { label: 'Sewa studio', amount: RENT, swatch: 'bg-plum/50' },
  { label: 'Kemasan & kado', amount: PACKAGING, swatch: 'bg-gold' },
  { label: 'Lainnya', amount: CONTENT + GATEWAY + MISC, swatch: 'bg-line-strong' },
]

const MATCH = { label: 'Cocok', tone: 'success', icon: 'check' } as const
const DIFF = { label: 'Selisih', tone: 'danger', icon: 'alert' } as const
const WAIT = { label: 'Menunggu', tone: 'warning', icon: 'clock' } as const

export const RECON_SAMPLE: ReconRow[] = [
  { id: 'TN-2610-0482', when: '19 Okt · 21.12', method: 'QRIS · GoPay', gross: 743_000, fee: 5_201, settlement: 'Masuk 20 Okt', status: WAIT },
  { id: 'TN-2610-0479', when: '19 Okt · 18.40', method: 'VA BCA', gross: 319_000, fee: 4_000, settlement: 'Masuk 20 Okt', status: WAIT },
  { id: 'TN-2610-0466', when: '18 Okt · 22.05', method: 'Kartu Visa', gross: 429_000, fee: 14_441, settlement: '19 Okt · BCA', status: MATCH },
  { id: 'TN-2610-0461', when: '18 Okt · 13.17', method: 'ShopeePay', gross: 578_000, fee: 11_560, settlement: '19 Okt · BCA', status: MATCH },
  { id: 'TN-2610-0455', when: '17 Okt · 20.48', method: 'VA Mandiri', gross: 289_000, fee: 4_000, settlement: '18 Okt · BCA', status: DIFF },
  { id: 'TN-2610-0450', when: '17 Okt · 09.02', method: 'Kredivo', gross: 718_000, fee: 16_514, settlement: '18 Okt · BCA', status: MATCH },
]

export const RECON_SAMPLE_SUMMARY: { tone: PillTone; text: string }[] = [
  { tone: 'success', text: '261 cocok' },
  { tone: 'danger', text: '2 selisih' },
  { tone: 'warning', text: '11 menunggu settlement' },
]
