import Link from 'next/link'
import { DataTable } from '../admin/DataTable'
import { StatusPill } from '../admin/StatusPill'
import { paymentLabel } from '@triplen/db/payment-methods'
import { formatIDR } from '@triplen/ui'
import { formatDateID, formatPhone } from '../admin/format'
import { canPrintLabel, needsReview, STATUS_PILL } from './status'
import type { OrderRow } from '@/app/(studio)/pesanan/data'

/**
 * The order list: a label checkbox (submitted by the surrounding form as ?n=…), number and date, customer with
 * WhatsApp, item count, total, payment method and status.
 */
export function OrdersTable({ rows }: { rows: OrderRow[] }) {
  return (
    <DataTable caption="Daftar pesanan" minWidth={860} hoverRows>
      <thead>
        <tr>
          <th scope="col" className="w-11">
            <span className="sr-only">Pilih untuk label</span>
          </th>
          <th scope="col">Pesanan</th>
          <th scope="col">Pelanggan</th>
          <th scope="col" className="text-right">
            Item
          </th>
          <th scope="col" className="text-right">
            Total
          </th>
          <th scope="col">Pembayaran</th>
          <th scope="col">Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((o) => {
          const pill = STATUS_PILL[o.status]
          return (
            <tr key={o.id}>
              <td>
                {canPrintLabel(o) && (
                  <label className="-m-2 flex size-11 cursor-pointer items-center justify-center">
                    <input type="checkbox" name="n" value={o.number} aria-label={`Pilih ${o.number} untuk label`} className="size-4 accent-plum" />
                  </label>
                )}
              </td>
              <td>
                <Link href={`/pesanan/${o.number}`} className="font-semibold">
                  {o.number}
                </Link>
                <div className="text-ink-muted">{formatDateID(o.createdAt, 'datetime')}</div>
              </td>
              <td>
                <div className="font-semibold">{o.contactName}</div>
                <div className="text-ink-muted">{formatPhone(o.whatsapp)}</div>
              </td>
              <td className="text-right">{o.items.reduce((n, i) => n + i.quantity, 0)}</td>
              <td className="text-right font-semibold">{formatIDR(o.totalIdr)}</td>
              <td>{paymentLabel(o.paymentMethod)}</td>
              <td>
                <div className="flex flex-wrap gap-1.5">
                  <StatusPill tone={pill.tone} icon={pill.icon}>
                    {pill.label}
                  </StatusPill>
                  {needsReview(o.payments) && (
                    <StatusPill tone="danger" icon="alert">
                      Perlu dicek
                    </StatusPill>
                  )}
                </div>
              </td>
            </tr>
          )
        })}
      </tbody>
    </DataTable>
  )
}
