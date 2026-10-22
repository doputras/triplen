import { useId, type ReactNode } from 'react'
import { cx } from './cx'

export interface PanelProps {
  title: string
  /** Keep the title for screen readers but do not draw it (a table card whose toolbar says it all). */
  titleHidden?: boolean
  subtitle?: ReactNode
  /** Top-right of the header: a link ("Kelola stok"), a legend, a SampleDataLabel. */
  action?: ReactNode
  /** A row under the header, edge to edge: filter tabs for a table card. */
  toolbar?: ReactNode
  /** No padding: for cards that hold a DataTable edge to edge. */
  flush?: boolean
  className?: string
  children: ReactNode
}

/** The card every admin section sits in: a labelled <section> on linen-raised with a hairline. */
export function Panel({ title, titleHidden, subtitle, action, toolbar, flush, className, children }: PanelProps) {
  const id = useId()
  const showHeader = !titleHidden || action
  return (
    <section aria-labelledby={id} className={cx('min-w-0 rounded-md border border-line bg-linen-raised', flush ? 'overflow-hidden' : 'p-5', className)}>
      {showHeader ? (
        <header className={cx('flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1', flush ? 'px-5 py-4' : 'mb-3')}>
          <div>
            <h2 id={id} className={cx('m-0 text-[15px] leading-6 font-semibold', titleHidden && 'sr-only')}>
              {title}
            </h2>
            {subtitle && <div className="text-body-sm text-ink-muted">{subtitle}</div>}
          </div>
          {action}
        </header>
      ) : (
        <h2 id={id} className="sr-only">
          {title}
        </h2>
      )}
      {toolbar && <div className="border-b border-line px-4 py-3.5">{toolbar}</div>}
      {children}
    </section>
  )
}
