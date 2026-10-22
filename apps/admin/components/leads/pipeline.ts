import type { PillTone } from '../admin/StatusPill'

export type StageKey = 'baru' | 'dihubungi' | 'tertarik' | 'menunggu-bayar' | 'pelanggan'
export type SourceKey = 'meta' | 'whatsapp' | 'instagram'
export type OwnerName = 'Ado' | 'Sekar' | 'Lia'

/** `label` is the board column, `short` the stage chip on the lead (the design words the last one differently). */
export const STAGES: { key: StageKey; label: string; short: string }[] = [
  { key: 'baru', label: 'Baru', short: 'Baru' },
  { key: 'dihubungi', label: 'Dihubungi', short: 'Dihubungi' },
  { key: 'tertarik', label: 'Tertarik', short: 'Tertarik' },
  { key: 'menunggu-bayar', label: 'Menunggu bayar', short: 'Menunggu bayar' },
  { key: 'pelanggan', label: 'Jadi pelanggan', short: 'Pelanggan' },
]

/** `filter` is the toolbar chip, `pill` the short tag on a card. */
export const SOURCES: Record<SourceKey, { filter: string; pill: string; tone: PillTone }> = {
  meta: { filter: 'Meta Lead Form', pill: 'Meta Lead Form', tone: 'plum' },
  whatsapp: { filter: 'Click-to-WhatsApp', pill: 'WhatsApp', tone: 'success' },
  instagram: { filter: 'Instagram DM', pill: 'IG DM', tone: 'warning' },
}

export const OWNERS: OwnerName[] = ['Ado', 'Sekar', 'Lia']
export const OWNER_TONE = { Ado: 'plum', Sekar: 'success', Lia: 'gold' } as const satisfies Record<OwnerName, 'plum' | 'success' | 'gold'>

export interface ReplyTemplate {
  label: string
  text: string
}

export interface Lead {
  id: string
  name: string
  /** Digits with the country code, as wa.me wants it: 6285700002210. */
  phone: string
  city: string
  want: string
  source: SourceKey
  stage: StageKey
  owner: OwnerName
  /** Epoch ms the lead came in. */
  receivedAt: number
  /** Estimated order value, summed in the column header. */
  valueIdr?: number
  product?: string
  ad?: { title: string; detail: string }
  /** The ad creative's photo: a store product photo path, drawn by the page (it needs the store's URL). */
  adImage?: string
  answers?: { label: string; value: string; quote?: boolean }[]
  /** Activity after the lead came in; `afterMin` is minutes after `receivedAt`. */
  activity?: { text: string; afterMin: number; tone: 'plum' | 'muted' }[]
  /** Ready-made replies; leads without their own get `replyTemplates` defaults. */
  templates?: ReplyTemplate[]
}

/** A lead still in "Baru" this long without a reply gets the warning. */
export const LATE_AFTER_MIN = 60

export const waitMinutes = (lead: Pick<Lead, 'receivedAt'>, now: number) => Math.max(0, Math.round((now - lead.receivedAt) / 60_000))

export const isLate = (stage: StageKey, waitMin: number) => stage === 'baru' && waitMin >= LATE_AFTER_MIN

/** "8m", "46m", "2j 14m", "4j", "1 hari", "2 hari". */
export function formatAgo(min: number): string {
  const m = Math.max(0, Math.round(min))
  if (m < 60) return `${m}m`
  if (m < 1440) return m % 60 ? `${Math.floor(m / 60)}j ${m % 60}m` : `${m / 60}j`
  return `${Math.floor(m / 1440)} hari`
}

/** "+62 857 •••• 2210": enough to recognise the number, not enough to copy it off a screen. */
export const maskPhone = (digits: string) => `+${digits.slice(0, 2)} ${digits.slice(2, 5)} •••• ${digits.slice(-4)}`

/** Opens a WhatsApp chat with the number, the message prefilled. */
export function waLink(phone: string, text?: string): string {
  const base = `https://wa.me/${phone.replace(/\D/g, '')}`
  return text ? `${base}?text=${encodeURIComponent(text)}` : base
}

/** The lead's own templates, or three that fit any lead. */
export function replyTemplates(lead: Pick<Lead, 'name' | 'templates'>): ReplyTemplate[] {
  if (lead.templates) return lead.templates
  const first = lead.name.split(' ')[0]
  return [
    {
      label: 'Jawab soal bahan',
      text: `Halo ${first}, terima kasih sudah mampir ke TripleN. Set kami dijahit dari katun yang ringan dan tetap sejuk walau tanpa AC. Mau aku kirimkan foto detail bahannya?`,
    },
    {
      label: 'Kirim tabel ukuran',
      text: `Halo ${first}, aku kirimkan tabel ukuran set TripleN lewat chat ini. Kalau ragu, ceritakan tinggi dan berat badanmu, nanti aku bantu pilihkan.`,
    },
    {
      label: 'Tawarkan set lengkap',
      text: `Halo ${first}, set TripleN dijual lengkap dengan atasan dan bawahan, jadi tinggal pilih motif dan ukuran. Kalau mau, aku siapkan link bayar QRIS supaya praktis.`,
    },
  ]
}
