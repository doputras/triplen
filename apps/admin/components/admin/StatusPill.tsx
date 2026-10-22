import type { ReactNode } from 'react'
import { AdminIcon, type AdminIconName } from './AdminIcon'
import { cx } from './cx'

export type PillTone = 'neutral' | 'success' | 'warning' | 'danger' | 'plum' | 'gold'

export interface StatusPillProps {
  tone?: PillTone
  size?: 'sm' | 'md'
  /** Status never relies on colour alone: pair the word with an icon where the state matters. */
  icon?: AdminIconName
  children: ReactNode
  className?: string
}

const TONE: Record<PillTone, string> = {
  neutral: 'bg-oat text-ink',
  success: 'bg-success-soft text-success',
  warning: 'bg-gold-soft text-gold-ink',
  danger: 'bg-danger-soft text-danger',
  plum: 'bg-plum-soft text-plum',
  gold: 'bg-gold-soft text-gold-ink inset-ring-1 inset-ring-gold/50',
}

/** A short status word on a soft tint: "Dibayar", "Kedaluwarsa", "VIP". */
export function StatusPill({ tone = 'neutral', size = 'md', icon, children, className }: StatusPillProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-xs font-semibold whitespace-nowrap',
        size === 'sm' ? 'px-1.5 py-px text-[11px] leading-4' : 'px-2 py-0.5 text-caption',
        TONE[tone],
        className,
      )}
    >
      {icon && <AdminIcon name={icon} size={size === 'sm' ? 11 : 12} strokeWidth={2.4} />}
      {children}
    </span>
  )
}
