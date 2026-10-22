'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AdminIcon } from '../admin/AdminIcon'
import { cx } from '../admin/cx'
import { isActive, type NavBadges, type NavItem } from './nav'

/** The grouped sidebar links with the current page marked (aria-current) from the URL. */
export function NavLinks({ groups, badges }: { groups: { label: string; items: NavItem[] }[]; badges: NavBadges }) {
  const pathname = usePathname()
  return (
    <div className="flex flex-col gap-5">
      {groups.map((g) => (
        <div key={g.label} className="flex flex-col gap-0.5">
          <div className="px-3 pb-1.5 eyebrow text-on-plum-deep/85">{g.label}</div>
          {g.items.map((item) => {
            const active = isActive(pathname, item.href)
            const badge = badges[item.key]
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'flex min-h-11 items-center gap-3 rounded-sm px-3 text-body-sm font-semibold no-underline transition-colors duration-200 ease-calm focus-visible:outline-on-plum-deep',
                  active ? 'bg-on-plum-deep text-plum-deep' : 'text-on-plum-deep hover:bg-on-plum-deep/10',
                )}
              >
                <AdminIcon name={item.icon} />
                <span className="flex-1">{item.label}</span>
                {badge ? (
                  <span
                    className={cx(
                      'h-5 min-w-5 rounded-full px-1.5 text-center text-[11px] leading-5 font-semibold tabular-nums',
                      active ? 'bg-plum text-on-plum' : 'bg-gold-soft text-gold-ink',
                    )}
                  >
                    {badge}
                    <span className="sr-only"> perlu perhatian</span>
                  </span>
                ) : null}
              </Link>
            )
          })}
        </div>
      ))}
    </div>
  )
}
