import type { ComponentProps } from 'react'
import type { Avatar } from '../admin/Avatar'
import type { PillTone } from '../admin/StatusPill'

export type SegmentKey = 'VIP' | 'Loyal' | 'Baru' | 'Berisiko' | 'Hadiah'
export type TabKey = 'semua' | 'vip' | 'loyal' | 'baru' | 'berisiko' | 'hadiah'
type DotTone = 'success' | 'plum' | 'muted' | 'gold'

export interface CustomerView {
  id: string
  name: string
  city: string
  /** Digits with the country code, for wa.me: 6281200000001. */
  phone: string
  segment: SegmentKey
  tags: string[]
  orders: number
  ltvIdr: number
  /** "Hari ini", "12 hari lalu", "1 bulan lalu". */
  last: string
  /** "Mar 2025". */
  since: string
  preference: string
  note: string
  timeline: { text: string; when: string; tone: DotTone }[]
}

/** The segment tabs, in the design's order (Hadiah is added: those customers are otherwise only reachable under Semua). */
export const SEGMENT_TABS: { key: TabKey; label: string; segment: SegmentKey | null }[] = [
  { key: 'semua', label: 'Semua', segment: null },
  { key: 'vip', label: 'VIP', segment: 'VIP' },
  { key: 'loyal', label: 'Loyal', segment: 'Loyal' },
  { key: 'baru', label: 'Baru', segment: 'Baru' },
  { key: 'berisiko', label: 'Berisiko', segment: 'Berisiko' },
  { key: 'hadiah', label: 'Hadiah', segment: 'Hadiah' },
]

export const SEGMENT_PILL: Record<SegmentKey, PillTone> = { VIP: 'gold', Loyal: 'plum', Baru: 'success', Berisiko: 'danger', Hadiah: 'neutral' }
export const SEGMENT_AVATAR: Record<SegmentKey, NonNullable<ComponentProps<typeof Avatar>['tone']>> = { VIP: 'gold', Loyal: 'plum', Baru: 'success', Berisiko: 'danger', Hadiah: 'oat' }
export const DOT: Record<DotTone, string> = { success: 'bg-success', plum: 'bg-plum', muted: 'bg-line-strong', gold: 'bg-gold-ink' }

/** No purchase for this many days = "Berisiko pergi" (the design's own definition). */
export const AT_RISK_DAYS = 90
/** ponytail: placeholder thresholds for real customers until the business defines its segments; tune here (or move to a table). */
export const VIP_LTV_IDR = 2_500_000
export const LOYAL_ORDERS = 3

export function segmentOf(c: { orders: number; ltvIdr: number; daysSinceLast: number | null; gift: boolean }): SegmentKey {
  if (c.daysSinceLast !== null && c.daysSinceLast > AT_RISK_DAYS) return 'Berisiko'
  if (c.ltvIdr >= VIP_LTV_IDR) return 'VIP'
  if (c.orders >= LOYAL_ORDERS) return 'Loyal'
  if (c.gift) return 'Hadiah'
  return 'Baru'
}

const WIB_OFFSET = 7 * 3_600_000
const DAY = 86_400_000

/** Calendar days between two moments on the shop's (WIB) clock. */
export const daysBetween = (from: Date, to: Date) => Math.floor((to.getTime() + WIB_OFFSET) / DAY) - Math.floor((from.getTime() + WIB_OFFSET) / DAY)

/** "Hari ini", "5 hari lalu", "1 bulan lalu"; past 90 days it counts days again, as the at-risk list does. */
export function lastLabel(days: number | null): string {
  if (days === null) return '—'
  if (days <= 0) return 'Hari ini'
  if (days < 30 || days > AT_RISK_DAYS) return `${days} hari lalu`
  return `${Math.floor(days / 30)} bulan lalu`
}

/** Name, city, or WhatsApp number (08… or 628…) contains the search text. */
export function matchesQuery(c: Pick<CustomerView, 'name' | 'city' | 'phone'>, q: string): boolean {
  const needle = q.trim().toLowerCase()
  if (!needle) return true
  const digits = needle.replace(/\D/g, '')
  const phone = digits.startsWith('0') ? `62${digits.slice(1)}` : digits
  return c.name.toLowerCase().includes(needle) || c.city.toLowerCase().includes(needle) || (digits.length >= 4 && c.phone.includes(phone))
}
