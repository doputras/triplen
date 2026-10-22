import { formatIDR } from '@triplen/ui'
import { DataTable } from '@/components/admin/DataTable'
import { Panel } from '@/components/admin/Panel'
import { StatusPill } from '@/components/admin/StatusPill'
import { isBalanced, totals, type TrialRow } from './ledger'

const amount = (n: number) => (n ? formatIDR(n) : '')

/** Trial balance (neraca saldo): every account's closing balance, with totals worked out from the rows and a debit = credit check. */
export function TrialBalance({ rows, date }: { rows: TrialRow[]; date: string }) {
  const t = totals(rows)
  const balanced = isBalanced(t)
  return (
    <Panel
      flush
      title={`Neraca saldo per ${date}`}
      action={
        balanced ? (
          <StatusPill tone="success" icon="check">
            Debit = kredit
          </StatusPill>
        ) : (
          <StatusPill tone="danger" icon="alert">
            Selisih {formatIDR(Math.abs(t.debit - t.credit))}
          </StatusPill>
        )
      }
    >
      <DataTable caption={`Neraca saldo per ${date}`} minWidth={560}>
        <thead>
          <tr>
            <th scope="col" className="w-[90px]">
              Akun
            </th>
            <th scope="col">Nama akun</th>
            <th scope="col" className="text-right">
              Debit
            </th>
            <th scope="col" className="text-right">
              Kredit
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.code}>
              <td className="text-ink-muted">{r.code}</td>
              <td>{r.name}</td>
              <td className="text-right">{amount(r.debit)}</td>
              <td className="text-right">{amount(r.credit)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-ink! text-label font-bold">
            <td />
            <td>Total</td>
            <td className="text-right">{formatIDR(t.debit)}</td>
            <td className="text-right">{formatIDR(t.credit)}</td>
          </tr>
        </tfoot>
      </DataTable>
    </Panel>
  )
}
