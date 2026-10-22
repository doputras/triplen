import { cx } from '../admin/cx'

/** Shown while the Supabase config is empty and every request signs in as the local dev owner. */
export function DevPill({ className }: { className?: string }) {
  return <span className={cx('rounded-xs bg-gold-soft px-2 py-0.5 text-caption font-semibold whitespace-nowrap text-gold-ink', className)}>Mode pengembangan</span>
}
