// Leads sample data, from docs/design/screens/admin/Admin-Leads.dc.html and Admin-Mobile-Lead.dc.html. Shown with a "Data contoh" label.
// ponytail: there is no leads table or Meta Lead Ads / WhatsApp / Instagram intake yet. Replace this module with a query once
// those exist (leads table + a webhook per channel); moves and replies then need a server action instead of local state.

import { STAGES, type Lead, type StageKey } from '@/components/leads/pipeline'

type SampleLead = Omit<Lead, 'receivedAt'> & {
  /** Minutes before "now" the lead came in, so the reply-time warnings stay true whenever the page is opened. */
  agoMin: number
}

const HOUR = 60
const DAY = 24 * HOUR

const SAMPLE_LEADS: SampleLead[] = [
  {
    id: 'rina-setiawati',
    name: 'Rina Setiawati',
    phone: '6285700002210',
    city: 'Jakarta Selatan',
    want: 'Cherry Dot Set, ukuran S. Tanya bahan adem atau tidak.',
    source: 'meta',
    stage: 'baru',
    owner: 'Sekar',
    agoMin: 2 * HOUR + 14,
    product: 'Cherry Dot Set',
    ad: { title: 'Gingham Edit · Formulir lead', detail: 'Iklan: Detail ric-rac · carousel · Instagram Feed' },
    adImage: '/products/sage-gingham-set.jpg',
    answers: [
      { label: 'Ukuran biasa', value: 'S' },
      { label: 'Motif favorit', value: 'Cherry Dot' },
      { label: 'Untuk', value: 'Diri sendiri' },
      { label: 'Pertanyaan', value: '"Bahannya adem atau tidak untuk tidur tanpa AC?"', quote: true },
    ],
    activity: [
      { text: 'Mengisi formulir lead di Instagram', afterMin: 0, tone: 'plum' },
      { text: 'Ditugaskan otomatis ke Sekar', afterMin: 0, tone: 'muted' },
      { text: 'Melihat Cherry Dot Set di situs, 2 kali', afterMin: 7, tone: 'muted' },
    ],
    templates: [
      {
        label: 'Jawab soal bahan',
        text: 'Halo Rina, terima kasih sudah mampir ke TripleN. Cherry Dot Set dari katun 120 gsm, ringan dan tetap sejuk walau tanpa AC. Ukuran S dadanya 96 cm, jatuhnya santai. Mau aku kirimkan foto detail bahannya?',
      },
      {
        label: 'Kirim tabel ukuran',
        text: 'Halo Rina, ini tabel ukuran Cherry Dot Set. Untuk ukuran S: lingkar dada 96 cm, panjang baju 64 cm. Kalau ragu, ceritakan tinggi dan beratmu, nanti aku bantu pilihkan.',
      },
      {
        label: 'Tawarkan set lengkap',
        text: 'Halo Rina, Cherry Dot Set bisa dipasangkan dengan celana Long Legs untuk malam yang lebih dingin. Kalau mau, aku siapkan link bayar QRIS supaya praktis.',
      },
    ],
  },
  { id: 'putri-amalia', name: 'Putri Amalia', phone: '6281300004601', city: 'Tangerang', want: 'Kado ulang tahun ibu, budget ±Rp 400 rb.', source: 'whatsapp', stage: 'baru', owner: 'Lia', agoMin: 46 },
  { id: 'larasati-w', name: 'Larasati W.', phone: '6281200007712', city: 'Semarang', want: 'Ada ukuran XXL untuk Plum Satin?', source: 'instagram', stage: 'baru', owner: 'Ado', agoMin: 12, product: 'Plum Satin Set' },
  { id: 'hana-yusuf', name: 'Hana Yusuf', phone: '6285600003180', city: 'Jakarta', want: 'Formulir: "Gingham Edit · Jakarta 25–34"', source: 'meta', stage: 'baru', owner: 'Sekar', agoMin: 8 },

  { id: 'citra-maharani', name: 'Citra Maharani', phone: '6281300008825', city: 'Bandung', want: 'Sudah kirim tabel ukuran, tunggu balasan.', source: 'meta', stage: 'dihubungi', owner: 'Lia', agoMin: DAY },
  { id: 'bunga-lestari', name: 'Bunga Lestari', phone: '6281200005539', city: 'Yogyakarta', want: 'Minta foto detail kerah Sage Gingham.', source: 'instagram', stage: 'dihubungi', owner: 'Ado', agoMin: DAY, product: 'Sage Gingham Set' },
  { id: 'wulan-sari', name: 'Wulan Sari', phone: '6285700006074', city: 'Makassar', want: 'Tanya ongkir ke Makassar.', source: 'whatsapp', stage: 'dihubungi', owner: 'Sekar', agoMin: 2 * DAY },

  { id: 'kirana-a', name: 'Kirana A.', phone: '6281300009016', city: 'Surabaya', want: 'Mau 3 set untuk bridesmaid, minta harga grup.', source: 'whatsapp', stage: 'tertarik', owner: 'Ado', agoMin: DAY, valueIdr: 957_000 },
  { id: 'tasya-n', name: 'Tasya N.', phone: '6285600004447', city: 'Depok', want: 'Pilih antara Sky dan Sage Gingham.', source: 'meta', stage: 'tertarik', owner: 'Lia', agoMin: 3 * DAY, valueIdr: 289_000 },

  { id: 'nina-febriani', name: 'Nina Febriani', phone: '6281200002268', city: 'Bogor', want: 'Link bayar VA Mandiri terkirim · Rp 349.000', source: 'meta', stage: 'menunggu-bayar', owner: 'Sekar', agoMin: 4 * HOUR, valueIdr: 349_000 },
  { id: 'gita-pramesti', name: 'Gita Pramesti', phone: '6285700001953', city: 'Malang', want: 'QRIS terkirim lewat WA · Rp 578.000', source: 'whatsapp', stage: 'menunggu-bayar', owner: 'Ado', agoMin: 6 * HOUR, valueIdr: 578_000 },

  { id: 'anisa-rahma', name: 'Anisa Rahma', phone: '6281300003394', city: 'Bekasi', want: 'Bayar VA BCA Rp 319.000 · masuk CRM', source: 'meta', stage: 'pelanggan', owner: 'Sekar', agoMin: 2 * DAY, valueIdr: 319_000 },
  { id: 'mega-ayu', name: 'Mega Ayu', phone: '6285600007781', city: 'Denpasar', want: 'Bayar QRIS Rp 289.000', source: 'instagram', stage: 'pelanggan', owner: 'Lia', agoMin: DAY, valueIdr: 289_000 },
]

/** Whole-pipeline totals from the design's column headers; the cards above are only the newest few of each column. */
const STAGE_TOTALS: Record<StageKey, { count: number; valueIdr: number }> = {
  baru: { count: 9, valueIdr: 0 },
  dihubungi: { count: 14, valueIdr: 0 },
  tertarik: { count: 11, valueIdr: 3_600_000 },
  'menunggu-bayar': { count: 5, valueIdr: 1_700_000 },
  pelanggan: { count: 95, valueIdr: 30_400_000 },
}

const toLead = ({ agoMin, ...lead }: SampleLead, now: number): Lead => ({ ...lead, receivedAt: now - agoMin * 60_000 })

/** The board: leads, "now" (so every card measures its wait against the same instant) and the leads not shown per column. */
export function getLeads() {
  const now = Date.now()
  const base = Object.fromEntries(
    STAGES.map(({ key }) => {
      const shown = SAMPLE_LEADS.filter((l) => l.stage === key)
      return [key, { count: STAGE_TOTALS[key].count - shown.length, valueIdr: STAGE_TOTALS[key].valueIdr - shown.reduce((n, l) => n + (l.valueIdr ?? 0), 0) }]
    }),
  ) as Record<StageKey, { count: number; valueIdr: number }>
  return { leads: SAMPLE_LEADS.map((l) => toLead(l, now)), now, base }
}

export function getLead(id: string) {
  const sample = SAMPLE_LEADS.find((l) => l.id === id)
  if (!sample) return null
  const now = Date.now()
  return { lead: toLead(sample, now), now }
}
