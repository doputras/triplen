import type { ReactNode } from 'react'
import { cx } from './cx'

export interface DataTableProps {
  /** Names the table for screen readers (drawn nowhere). */
  caption: string
  /** Below this width the table scrolls sideways instead of squeezing. */
  minWidth?: number
  /** flush: edge-to-edge in a flush Panel, tinted header. plain: inside a padded Panel, no tint, no edge padding. */
  variant?: 'flush' | 'plain'
  /** Rows tint on hover (rows that are links). */
  hoverRows?: boolean
  className?: string
  /** <thead> and <tbody> (and <tfoot>). Right-align numbers with className="text-right" on both th and td. */
  children: ReactNode
}

const BASE = [
  'w-full border-collapse text-body-sm tabular-nums',
  '[&_th:not(.text-right,.text-center)]:text-left [&_th]:font-semibold [&_thead]:text-ink-muted',
  '[&_tbody_tr]:border-t [&_tbody_tr]:border-line [&_tfoot_tr]:border-t [&_tfoot_tr]:border-line',
].join(' ')

const VARIANT = {
  flush: '[&_thead]:bg-linen [&_th]:px-2 [&_th]:py-2.5 [&_td]:px-2 [&_td]:py-2.5 [&_tr>:first-child]:pl-4 [&_tr>:last-child]:pr-4',
  plain: '[&_th]:px-2 [&_th]:py-2 [&_td]:px-2 [&_td]:py-2.5 [&_tr>:first-child]:pl-0 [&_tr>:last-child]:pr-0',
} as const

/** A scrollable, keyboard-reachable table with the admin look. Pass plain <thead>/<tbody> markup. */
export function DataTable({ caption, minWidth = 640, variant = 'flush', hoverRows, className, children }: DataTableProps) {
  return (
    <div className="overflow-x-auto" role="region" aria-label={caption} tabIndex={0}>
      <table className={cx(BASE, VARIANT[variant], hoverRows && '[&_tbody_tr:hover]:bg-linen', className)} style={{ minWidth }}>
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  )
}
