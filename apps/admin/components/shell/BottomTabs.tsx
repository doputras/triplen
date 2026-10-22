'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AdminIcon, type AdminIconName } from '../admin/AdminIcon'
import { cx } from '../admin/cx'
import { isActive } from './nav'
import { MenuTrigger } from './MobileMenu'

const TAB = 'flex flex-col items-center justify-center gap-1 text-[11px] font-semibold no-underline'

/** Phone navigation (under 860px): five tabs, the last one opens the full menu. "Uang" is hidden from roles without money access. */
export function BottomTabs({ showMoney }: { showMoney: boolean }) {
  const pathname = usePathname()
  const tabs: { label: string; href: string; icon: AdminIconName }[] = [
    { label: 'Ringkasan', href: '/', icon: 'overview' },
    { label: 'Pesanan', href: '/pesanan', icon: 'orders' },
    { label: 'Leads', href: '/leads', icon: 'leads' },
    ...(showMoney ? [{ label: 'Uang', href: '/keuangan', icon: 'finance' as const }] : []),
  ]
  return (
    <nav
      aria-label="Navigasi admin"
      className="fixed inset-x-0 bottom-0 z-30 grid h-[calc(72px+env(safe-area-inset-bottom))] border-t border-line bg-linen-raised pb-[calc(6px+env(safe-area-inset-bottom))] min-[860px]:hidden"
      style={{ gridTemplateColumns: `repeat(${tabs.length + 1}, minmax(0, 1fr))` }}
    >
      {tabs.map((t) => {
        const active = isActive(pathname, t.href)
        return (
          <Link key={t.href} href={t.href} aria-current={active ? 'page' : undefined} className={cx(TAB, active ? 'font-bold text-plum' : 'text-ink-muted')}>
            <AdminIcon name={t.icon} size={22} strokeWidth={active ? 1.6 : 1.5} />
            {t.label}
          </Link>
        )
      })}
      <MenuTrigger className={cx(TAB, 'text-ink-muted')}>
        <AdminIcon name="more" size={22} />
        Lainnya
      </MenuTrigger>
    </nav>
  )
}
