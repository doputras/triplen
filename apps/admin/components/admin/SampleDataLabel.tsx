import { cx } from './cx'

/** Marks numbers that come from the design's sample data, not the database. */
export function SampleDataLabel({ className, children = 'Data contoh' }: { className?: string; children?: string }) {
  return <span className={cx('inline-block rounded-xs bg-gold-soft px-2.5 py-[3px] text-caption font-semibold text-gold-ink', className)}>{children}</span>
}
