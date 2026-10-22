import { cx } from '@/components/admin/cx'
import { formatJuta } from './juta'
import type { Expense } from '@/app/(studio)/keuangan/sample-data'

/** One stacked bar for the month's spending, and a legend that carries the actual amounts. */
export function ExpenseBreakdown({ expenses }: { expenses: Expense[] }) {
  return (
    <>
      <div aria-hidden="true" className="flex h-3.5 gap-0.5 overflow-hidden rounded-xs">
        {expenses.map((e) => (
          <span key={e.label} className={cx('block h-3.5', e.swatch)} style={{ flex: `${e.amount} 1 0` }} />
        ))}
      </div>
      <ul className="m-0 mt-3.5 flex list-none flex-wrap gap-x-6 gap-y-2.5 p-0">
        {expenses.map((e) => (
          <li key={e.label} className="flex items-center gap-2 text-body-sm">
            <span aria-hidden="true" className={cx('size-2.5 rounded-xs', e.swatch)} />
            <span>{e.label}</span>
            <span className="font-semibold tabular-nums">{formatJuta(e.amount)}</span>
          </li>
        ))}
      </ul>
    </>
  )
}
