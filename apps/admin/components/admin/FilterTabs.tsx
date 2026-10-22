import Link from 'next/link'
import { cx } from './cx'

export interface FilterTab {
  label: string
  href: string
  count?: number
  active?: boolean
}

/** Filter chips as links (the filter lives in the URL, so it survives a reload and needs no client JS). */
export function FilterTabs({ label, tabs, className }: { label: string; tabs: FilterTab[]; className?: string }) {
  return (
    <nav aria-label={label} className={className}>
      <ul className="m-0 flex list-none flex-wrap gap-1.5 p-0">
        {tabs.map((t) => (
          <li key={t.label}>
            <Link
              href={t.href}
              aria-current={t.active ? 'true' : undefined}
              // The 34px chip keeps a 44px hit area through the pseudo-element.
              className={cx(
                "relative inline-flex h-[34px] items-center gap-1.5 rounded-sm px-3 text-body-sm font-semibold no-underline transition-colors duration-200 ease-calm after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
                t.active ? 'bg-plum text-on-plum' : 'text-ink inset-ring-[1.5px] inset-ring-line hover:bg-linen',
              )}
            >
              {t.label}
              {t.count !== undefined && <span className="font-medium tabular-nums opacity-80">{t.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
