// Akuntansi sample data, copied from docs/design/screens/admin/Admin-Accounting.dc.html.
// Shown with a "Data contoh" label until journal posting from Midtrans settlements, stock and the BCA statement exists.
// Type-only imports from the components so this file runs under plain `tsx --test` (no path aliases).

import type { JournalEntry, TrialRow } from '../../../components/accounting/ledger'

/** Omzet bruto Oktober, the base of PPh final UMKM 0,5%. */
export const GROSS_SALES = 86_400_000
export const PPH_DEADLINE = '15 November 2026'
export const TRIAL_DATE = '19 Oktober 2026'

export const JOURNAL: JournalEntry[] = [
  {
    no: 'JU-1019-14',
    date: '19 Okt 2026',
    memo: 'Penjualan TN-2610-0482 · QRIS via Midtrans',
    source: 'Otomatis · Midtrans',
    auto: true,
    lines: [
      { code: '1-1130', name: 'Piutang Midtrans', debit: 737_799, credit: 0 },
      { code: '6-1400', name: 'Beban payment gateway', debit: 5_201, credit: 0 },
      { code: '4-1000', name: 'Penjualan', debit: 0, credit: 718_000 },
      { code: '4-1100', name: 'Pendapatan ongkos kirim', debit: 0, credit: 25_000 },
    ],
  },
  {
    no: 'JU-1019-15',
    date: '19 Okt 2026',
    memo: 'HPP TN-2610-0482 · 2 set keluar gudang',
    source: 'Otomatis · Stok',
    auto: true,
    lines: [
      { code: '5-1000', name: 'Harga pokok penjualan', debit: 272_000, credit: 0 },
      { code: '1-1300', name: 'Persediaan barang jadi', debit: 0, credit: 272_000 },
    ],
  },
  {
    no: 'JU-1018-09',
    date: '18 Okt 2026',
    memo: 'Settlement Midtrans masuk BCA',
    source: 'Otomatis · Mutasi BCA',
    auto: true,
    lines: [
      { code: '1-1120', name: 'Bank BCA operasional', debit: 4_211_420, credit: 0 },
      { code: '1-1130', name: 'Piutang Midtrans', debit: 0, credit: 4_211_420 },
    ],
  },
  {
    no: 'JU-1017-04',
    date: '17 Okt 2026',
    memo: 'Pembelian kain gingham 120 m · CV Tekstil Sejahtera',
    source: 'Manual · Sekar',
    auto: false,
    lines: [
      { code: '1-1310', name: 'Persediaan bahan baku', debit: 4_800_000, credit: 0 },
      { code: '1-1120', name: 'Bank BCA operasional', debit: 0, credit: 4_800_000 },
    ],
  },
]

const dr = (code: string, name: string, debit: number): TrialRow => ({ code, name, debit, credit: 0 })
const cr = (code: string, name: string, credit: number): TrialRow => ({ code, name, debit: 0, credit })

/** Closing balances on 19 October. The four entries above are only the latest postings, so this is not rebuilt from them. */
export const TRIAL_BALANCE: TrialRow[] = [
  dr('1-1110', 'Kas kecil', 1_250_000),
  dr('1-1120', 'Bank BCA operasional', 121_400_000),
  dr('1-1130', 'Piutang Midtrans', 27_200_000),
  dr('1-1140', 'Piutang marketplace', 18_200_000),
  dr('1-1300', 'Persediaan', 64_500_000),
  dr('1-2100', 'Peralatan jahit & studio', 18_000_000),
  cr('2-1000', 'Utang usaha', 12_400_000),
  cr('2-1100', 'Utang kartu kredit', 3_880_000),
  cr('2-1200', 'Utang PPh final', 432_000),
  cr('3-1000', 'Modal pemilik', 150_000_000),
  cr('3-2000', 'Laba ditahan', 63_770_000),
  cr('4-1000', 'Penjualan bersih', 86_400_000),
  dr('5-1000', 'Harga pokok penjualan', 37_200_000),
  dr('6-1100', 'Beban iklan', 9_800_000),
  dr('6-1200', 'Beban gaji & honor', 10_500_000),
  dr('6-1300', 'Beban sewa', 3_000_000),
  dr('6-1500', 'Beban kemasan', 2_400_000),
  dr('6-1900', 'Beban lain-lain', 3_000_000),
  dr('7-1000', 'Beban PPh final', 432_000),
]

export const REPORTS = [
  { title: 'Laba rugi', text: 'Per bulan, kuartal, atau tahun. Bandingkan dengan periode lalu.' },
  { title: 'Neraca', text: 'Aset, kewajiban, dan modal per tanggal pilihan.' },
  { title: 'Arus kas', text: 'Metode langsung dari mutasi BCA dan settlement gateway.' },
  { title: 'Buku besar', text: 'Rincian transaksi per akun, bisa disaring per kanal.' },
  { title: 'Laporan stok & HPP', text: 'Nilai persediaan per SKU dengan metode rata-rata.' },
  { title: 'Rekap pajak', text: 'Dasar PPh final UMKM 0,5% per bulan, siap disetor.' },
]

/** The month-end close checklist; `done` is where the design starts. The last step is the lock and waits for the rest. */
export const CLOSE_STEPS = [
  { title: 'Rekonsiliasi bank BCA', text: 'Semua mutasi tercatat', done: true },
  { title: 'Catat gaji Oktober', text: 'Rp 10,5 jt · 3 orang', done: true },
  { title: 'Cocokkan tagihan Meta Ads', text: 'Invoice kartu kredit', done: true },
  { title: 'Rekonsiliasi Midtrans', text: '2 transaksi selisih perlu dicek', done: false },
  { title: 'Stok opname', text: 'Hitung fisik gudang Bandung', done: false },
  { title: 'Kunci periode', text: 'Setelah semua langkah selesai', done: false },
]
