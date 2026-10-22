import type { ReactNode } from 'react'
import { cx } from './cx'

export interface BadgeProps {
  tone?: 'neutral' | 'new' | 'limited' | 'sale' | 'success' | 'soldout'
  children?: ReactNode
  className?: string
}

const TONE = {
  neutral: 'bg-oat text-ink',
  new: 'bg-plum-soft text-plum',
  limited: 'bg-gold-soft text-gold-ink',
  sale: 'bg-plum text-on-plum',
  success: 'bg-success-soft text-success',
  soldout: 'bg-linen-raised text-ink-muted inset-ring-1 inset-ring-line-strong',
}

export function Badge({ tone = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[11px] leading-4 font-semibold tracking-[.06em] uppercase',
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
