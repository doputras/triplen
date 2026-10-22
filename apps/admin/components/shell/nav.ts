import type { AdminIconName } from '../admin/AdminIcon'

export type NavKey = 'overview' | 'orders' | 'products' | 'crm' | 'leads' | 'marketing' | 'finance' | 'accounting'

export interface NavItem {
  key: NavKey
  label: string
  href: string
  icon: AdminIconName
  /** Keuangan and Akuntansi: only owner, admin, finance and accountant see the item (and requireStaff(FINANCE_ROLES) guards the route). */
  money?: true
}

/**
 * The studio's navigation, in design order. A new screen = one entry here + its route folder under app/(studio)/.
 * The active item is derived from the URL (isActive), so pages never declare it.
 */
export const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: 'Toko',
    items: [
      { key: 'overview', label: 'Ringkasan', href: '/', icon: 'overview' },
      { key: 'orders', label: 'Pesanan', href: '/pesanan', icon: 'orders' },
      { key: 'products', label: 'Produk & stok', href: '/produk', icon: 'products' },
    ],
  },
  { label: 'Pelanggan', items: [{ key: 'crm', label: 'Pelanggan', href: '/pelanggan', icon: 'crm' }, { key: 'leads', label: 'Leads', href: '/leads', icon: 'leads' }] },
  { label: 'Pertumbuhan', items: [{ key: 'marketing', label: 'Marketing & Ads', href: '/marketing', icon: 'marketing' }] },
  {
    label: 'Uang',
    items: [
      { key: 'finance', label: 'Keuangan', href: '/keuangan', icon: 'finance', money: true },
      { key: 'accounting', label: 'Akuntansi', href: '/akuntansi', icon: 'accounting', money: true },
    ],
  },
]

/** Counts shown as pills on nav items. Missing or 0 = no pill. */
export type NavBadges = Partial<Record<NavKey, number>>

/** "/" is only the overview; every other item owns its path and everything under it. */
export function isActive(pathname: string, href: string): boolean {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
}
