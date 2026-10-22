import { cx } from './cx'

const TONE = {
  plum: 'bg-plum text-on-plum',
  gold: 'bg-gold-soft text-gold-ink',
  success: 'bg-success text-on-plum',
  danger: 'bg-danger text-on-plum',
  oat: 'bg-oat text-ink',
} as const

/** Initials in a circle: staff, customers, lead owners. */
export function Avatar({ name, tone = 'gold', size = 34, className }: { name: string; tone?: keyof typeof TONE; size?: number; className?: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-bold', TONE[tone], className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.37) }}
    >
      {initials}
    </span>
  )
}
