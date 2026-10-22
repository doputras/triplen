import { cx } from './cx'

/** A thin progress bar. value 0 to 1. Decorative unless `label` is given (then it is a progressbar). */
export function ProgressBar({ value, tone = 'plum', label, className }: { value: number; tone?: 'plum' | 'danger'; label?: string; className?: string }) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100)
  return (
    <span
      className={cx('block h-1.5 rounded-full bg-oat', className)}
      {...(label ? { role: 'progressbar', 'aria-label': label, 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 } : { 'aria-hidden': true })}
    >
      <span className={cx('block h-1.5 rounded-full', tone === 'danger' ? 'bg-danger' : 'bg-plum')} style={{ width: `${pct}%` }} />
    </span>
  )
}
