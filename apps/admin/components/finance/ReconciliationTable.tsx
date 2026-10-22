import { formatIDR } from '@triplen/ui'
import type { AdminIconName } from '@/components/admin/AdminIcon'
import { DataTable } from '@/components/admin/DataTable'
import { StatusPill, type PillTone } from '@/components/admin/StatusPill'

/** One Midtrans transaction. fee and settlement are null until the settlement sync exists (real payments rows do not carry them). */
export interface ReconRow {
  id: string
  /** "19 Okt · 21.12". */
  when: string
  method: string
  /** Second line under the method: "Midtrans" or "Simulasi". */
  via?: string
  gross: number
  fee: number | null
  settlement: string | null
  status: { label: string; tone: PillTone; icon: AdminIconName }
}

const Missing = () => (
  <>
    <span aria-hidden="true">—</span>
    <span className="sr-only">belum tersedia</span>
  </>
)

/** Midtrans transactions against orders and the bank statement: gross, gateway fee, net, settlement and a status word with an icon. */
export function ReconciliationTable({ rows }: { rows: ReconRow[] }) {
  return (
    <DataTable caption="Rekonsiliasi payment gateway" minWidth={900}>
      <thead>
        <tr>
          <th scope="col">Pesanan</th>
          <th scope="col">Metode</th>
          <th scope="col" className="text-right">
            Bruto
          </th>
          <th scope="col" className="text-right">
            Biaya gateway
          </th>
          <th scope="col" className="text-right">
            Neto
          </th>
          <th scope="col">Settlement</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.id}>
            <td>
              <div className="font-semibold">{r.id}</div>
              <div className="text-ink-muted">{r.when}</div>
            </td>
            <td>
              {r.method}
              {r.via && <div className="text-caption text-ink-muted">{r.via}</div>}
            </td>
            <td className="text-right">{formatIDR(r.gross)}</td>
            <td className="text-right text-ink-muted">{r.fee === null ? <Missing /> : `−${formatIDR(r.fee)}`}</td>
            <td className="text-right font-semibold">{r.fee === null ? <Missing /> : formatIDR(r.gross - r.fee)}</td>
            <td className="text-ink-muted">{r.settlement ?? <Missing />}</td>
            <td>
              <StatusPill tone={r.status.tone} icon={r.status.icon}>
                {r.status.label}
              </StatusPill>
            </td>
          </tr>
        ))}
      </tbody>
    </DataTable>
  )
}
