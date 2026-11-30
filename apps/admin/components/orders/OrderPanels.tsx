import type { ReactNode } from 'react'
import { formatIDR } from '@triplen/ui'
import type { PaymentStatus } from '@triplen/db'
import { paymentLabel } from '@triplen/db/payment-methods'
import { DataTable } from '../admin/DataTable'
import { Panel } from '../admin/Panel'
import { StatusPill, type PillTone } from '../admin/StatusPill'
import { formatDateID } from '../admin/format'
import { CopyCustomerLink } from './CopyCustomerLink'
import { shippingLine } from '../labels/label'
import { CHANNEL_LABEL, isManual, orderPaymentLabel, phoneText } from './status'
import type { OrderDetail } from '@/app/(studio)/pesanan/data'

function Facts({ rows }: { rows: [label: string, value: ReactNode][] }) {
  return (
    <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-body-sm">
      {rows.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="text-ink-muted">{label}</dt>
          <dd className="m-0 text-right font-medium tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function ItemsPanel({ order }: { order: OrderDetail }) {
  const units = order.items.reduce((n, i) => n + i.quantity, 0)
  return (
    <Panel flush title="Isi pesanan" subtitle={`${units} set`}>
      <DataTable caption="Isi pesanan" minWidth={560}>
        <thead>
          <tr>
            <th scope="col">Produk</th>
            <th scope="col">Ukuran</th>
            <th scope="col" className="text-right">
              Jumlah
            </th>
            <th scope="col" className="text-right">
              Harga
            </th>
            <th scope="col" className="text-right">
              Subtotal
            </th>
          </tr>
        </thead>
        <tbody>
          {order.items.map((i) => (
            <tr key={i.id}>
              <td>
                <div className="serif text-[15px] font-[450]">{i.productName}</div>
                <div className="text-caption text-ink-muted">{i.sku}</div>
              </td>
              <td>{i.size}</td>
              <td className="text-right">{i.quantity}</td>
              <td className="text-right">{formatIDR(i.unitPriceIdr)}</td>
              <td className="text-right font-semibold">{formatIDR(i.unitPriceIdr * i.quantity)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="text-body-sm">
          <tr>
            <td colSpan={4} className="text-right text-ink-muted">
              Subtotal
            </td>
            <td className="text-right">{formatIDR(order.subtotalIdr)}</td>
          </tr>
          {order.discountIdr > 0 && (
            <tr>
              <td colSpan={4} className="text-right text-ink-muted">
                Diskon{order.voucherCode ? ` (${order.voucherCode})` : ''}
              </td>
              <td className="text-right">−{formatIDR(order.discountIdr)}</td>
            </tr>
          )}
          <tr>
            <td colSpan={4} className="text-right text-ink-muted">
              Ongkir {shippingLine(order.courier, order.courierService)}
            </td>
            <td className="text-right">{formatIDR(order.shippingIdr)}</td>
          </tr>
          <tr className="font-bold">
            <td colSpan={4} className="text-right">
              Total
            </td>
            <td className="text-right text-[15px]">{formatIDR(order.totalIdr)}</td>
          </tr>
        </tfoot>
      </DataTable>
    </Panel>
  )
}

const PAYMENT: Record<PaymentStatus, { label: string; tone: PillTone }> = {
  pending: { label: 'Menunggu', tone: 'warning' },
  settlement: { label: 'Berhasil', tone: 'success' },
  expire: { label: 'Kedaluwarsa', tone: 'danger' },
  deny: { label: 'Ditolak', tone: 'danger' },
  cancel: { label: 'Dibatalkan', tone: 'danger' },
  failure: { label: 'Gagal', tone: 'danger' },
  refund: { label: 'Dikembalikan', tone: 'neutral' },
}

/** Every payment attempt (the customer can switch method), newest first. */
export function PaymentsPanel({ order }: { order: OrderDetail }) {
  return (
    <Panel flush title="Percobaan pembayaran" subtitle="Satu baris per metode yang dicoba pelanggan">
      <DataTable caption="Percobaan pembayaran" minWidth={560}>
        <thead>
          <tr>
            <th scope="col">Metode</th>
            <th scope="col">Dibuat</th>
            <th scope="col" className="text-right">
              Jumlah
            </th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {order.payments.map((p) => {
            const s = PAYMENT[p.status]
            const needsRefund = Boolean(p.details?.needsRefund)
            const review = p.details?.needsReview === true
            return (
              <tr key={p.id}>
                <td>
                  <div className="font-semibold">{paymentLabel(p.method)}</div>
                  <div className="text-caption text-ink-muted">
                    {p.provider === 'midtrans' ? 'Midtrans' : 'Simulasi'}
                    {p.vaNumber ? ` · VA ${p.vaNumber}` : ''}
                  </div>
                </td>
                <td>{formatDateID(p.createdAt, 'datetime')}</td>
                <td className="text-right">{formatIDR(p.grossIdr)}</td>
                <td>
                  <div className="flex flex-wrap gap-1.5">
                    <StatusPill tone={s.tone}>{s.label}</StatusPill>
                    {needsRefund && (
                      <StatusPill tone="warning" icon="alert">
                        Perlu refund
                      </StatusPill>
                    )}
                    {review && (
                      <StatusPill tone="danger" icon="alert">
                        Perlu dicek
                      </StatusPill>
                    )}
                  </div>
                  {review && <div className="mt-1 text-caption text-ink-muted">Dana kembali ke pembeli setelah pesanan dikemas atau dikirim.</div>}
                </td>
              </tr>
            )
          })}
        </tbody>
      </DataTable>
    </Panel>
  )
}

/** `customerLink`: the customer's order-status link, or null when this role may not hand it out. */
export function CustomerPanel({ order, customerLink }: { order: OrderDetail; customerLink: string | null }) {
  return (
    <Panel title="Pelanggan & alamat">
      <div className="flex flex-col gap-3 text-body-sm">
        <div>
          <div className="font-semibold">{order.contactName}</div>
          {/^\d+$/.test(order.whatsapp) ? (
            <a href={`https://wa.me/${order.whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold tabular-nums">
              WhatsApp {phoneText(order.whatsapp)}
            </a>
          ) : (
            <div className="font-semibold tabular-nums">{order.whatsapp}</div>
          )}
          {order.email && <div className="text-ink-muted">{order.email}</div>}
          {customerLink && (
            <div className="mt-2">
              <CopyCustomerLink url={customerLink} />
            </div>
          )}
        </div>
        <address className="m-0 border-t border-line pt-3 not-italic">
          {order.addressLine}
          <br />
          {order.district}, {order.city}
          <br />
          {order.province} {order.postalCode}
          {order.addressNote && <div className="mt-1 text-ink-muted">Catatan alamat: {order.addressNote}</div>}
        </address>
        {order.giftWrap && (
          <div className="border-t border-line pt-3">
            <StatusPill tone="gold">Bungkus kado</StatusPill>
            {order.giftMessage && <p className="m-0 mt-2 text-ink-muted">Kartu ucapan: {order.giftMessage}</p>}
          </div>
        )}
      </div>
    </Panel>
  )
}

export function ShippingPanel({ order }: { order: OrderDetail }) {
  return (
    <Panel title="Pengiriman & riwayat">
      <Facts
        rows={[
          ['Saluran', CHANNEL_LABEL[order.channel]],
          ...(isManual(order) ? ([['Pembayaran', orderPaymentLabel(order.paymentMethod)]] as [string, string][]) : []),
          ['Kurir', shippingLine(order.courier, order.courierService)],
          ['Nomor resi', order.trackingNumber ?? 'Belum ada'],
          ['Pesanan dibuat', formatDateID(order.createdAt, 'datetime')],
          ['Batas bayar', order.status === 'pending_payment' && order.paymentExpiresAt ? formatDateID(order.paymentExpiresAt, 'datetime') : '–'],
          ['Dibayar', order.paidAt ? formatDateID(order.paidAt, 'datetime') : '–'],
          ['Dikirim', order.shippedAt ? formatDateID(order.shippedAt, 'datetime') : '–'],
        ]}
      />
    </Panel>
  )
}
