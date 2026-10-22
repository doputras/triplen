import type { ReactNode } from 'react'
import { cx } from './cx'
import { Icon, type IconName } from './Icon'

export interface InlineMessageProps {
  tone?: 'success' | 'danger' | 'info' | 'gift'
  title?: string
  icon?: IconName
  children?: ReactNode
  className?: string
}

const TONE = {
  info: { box: 'bg-oat text-ink', icon: 'info' },
  success: { box: 'bg-success-soft text-success', icon: 'check' },
  danger: { box: 'bg-danger-soft text-danger', icon: 'info' },
  gift: { box: 'bg-gold-soft text-gold-ink', icon: 'sparkle' },
} as const

export function InlineMessage({ tone = 'info', title, icon, children, className }: InlineMessageProps) {
  const t = TONE[tone]
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cx('flex items-start gap-3 rounded-sm px-4 py-3 text-label', t.box, className)}
    >
      <Icon name={icon ?? t.icon} size={20} />
      <div className="text-ink">
        {title && <strong className="block font-semibold text-current">{title}</strong>}
        {children}
      </div>
    </div>
  )
}
