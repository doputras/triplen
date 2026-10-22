import { cx } from '@/components/admin/cx'
import { formatJuta } from './juta'
import type { PlRow } from '@/app/(studio)/keuangan/sample-data'

/** The short profit and loss: subtotals ruled in a hairline, the net line in ink. Costs are negative. */
export function ProfitLoss({ rows }: { rows: PlRow[] }) {
  return (
    <table className="w-full border-collapse text-body-sm tabular-nums">
      <caption className="sr-only">Laba rugi ringkas</caption>
      <tbody>
        {rows.map((r) => (
          <tr key={r.label} className={cx(r.kind === 'total' && 'border-t border-ink', r.kind === 'sub' && 'border-t border-line')}>
            <th scope="row" className={cx('py-[7px] text-left', r.kind ? 'font-semibold' : 'pl-3 font-normal text-ink-muted')}>
              {r.label}
            </th>
            <td className={cx('py-[7px] text-right', r.kind === 'total' ? 'text-[15px] font-bold' : r.kind && 'font-semibold')}>{formatJuta(r.amount)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
