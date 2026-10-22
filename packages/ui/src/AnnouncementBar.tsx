import Link from 'next/link'
import type { ReactNode } from 'react'
import { cx } from './cx'
import { Icon, type IconName } from './Icon'

export interface AnnouncementBarProps {
  children: ReactNode
  /** Defaults to the truck icon; `false` hides it. */
  icon?: IconName | false
  href?: string
  linkLabel?: string
  className?: string
}

export function AnnouncementBar({ children, icon = 'truck', href, linkLabel = 'Lihat', className }: AnnouncementBarProps) {
  return (
    <div
      role="region"
      aria-label="Pengumuman"
      className={cx(
        'flex min-h-10 items-center justify-center gap-2 bg-plum-deep px-4 py-2 text-center text-body-sm text-on-plum-deep',
        className,
      )}
    >
      {icon !== false && <Icon name={icon} size={18} />}
      <p className="m-0">{children}</p>
      {href && (
        <Link href={href} className="rounded-xs font-semibold text-inherit underline underline-offset-[3px]">
          {linkLabel}
        </Link>
      )}
    </div>
  )
}
