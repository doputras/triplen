import { formatIDR } from '@triplen/ui'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { cx } from '@/components/admin/cx'
import { DataTable } from '@/components/admin/DataTable'
import { StatusPill } from '@/components/admin/StatusPill'
import { isBalanced, totals, type JournalEntry } from './ledger'

const amount = (n: number) => (n ? formatIDR(n) : '')

/** General journal: one card per entry (number, date, memo, source), its lines, and a total row that says whether debit equals credit. */
export function JournalEntries({ entries }: { entries: JournalEntry[] }) {
  return (
    <div className="flex flex-col gap-3">
      {entries.map((e) => {
        const t = totals(e.lines)
        const balanced = isBalanced(t)
        return (
          <article key={e.no} className="overflow-hidden rounded-md border border-line bg-linen-raised">
            <header className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line px-[18px] py-3">
              <div>
                <span className="font-bold tabular-nums">{e.no}</span>
                <span className="text-ink-muted"> · {e.date}</span>
                <div className="mt-0.5 text-label">{e.memo}</div>
              </div>
              <StatusPill tone={e.auto ? 'success' : 'neutral'}>{e.source}</StatusPill>
            </header>
            <DataTable caption={`Baris jurnal ${e.no}`} minWidth={560}>
              <thead>
                <tr>
                  <th scope="col" className="w-[90px]">
                    Akun
                  </th>
                  <th scope="col">Nama akun</th>
                  <th scope="col" className="w-[140px] text-right">
                    Debit
                  </th>
                  <th scope="col" className="w-[140px] text-right">
                    Kredit
                  </th>
                </tr>
              </thead>
              <tbody>
                {e.lines.map((l) => (
                  <tr key={`${l.code}-${l.debit}-${l.credit}`}>
                    <td className="text-ink-muted">{l.code}</td>
                    <td className={l.credit ? 'pl-7!' : undefined}>{l.name}</td>
                    <td className="text-right">{amount(l.debit)}</td>
                    <td className="text-right">{amount(l.credit)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-ink! font-bold">
                  <td />
                  <td>
                    <span className={cx('inline-flex items-center gap-1.5', balanced ? 'text-success' : 'text-danger')}>
                      <AdminIcon name={balanced ? 'check' : 'alert'} size={14} strokeWidth={2.4} />
                      {balanced ? 'Seimbang' : 'Tidak seimbang'}
                    </span>
                  </td>
                  <td className="text-right">{formatIDR(t.debit)}</td>
                  <td className="text-right">{formatIDR(t.credit)}</td>
                </tr>
              </tfoot>
            </DataTable>
          </article>
        )
      })}
    </div>
  )
}
