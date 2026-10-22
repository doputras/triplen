import { db, orders, paymentLabel, payments, type PaymentStatus } from '@triplen/db'
import { desc, eq, sql } from 'drizzle-orm'
import { formatDateID } from '@/components/admin/format'
import type { PillTone } from '@/components/admin/StatusPill'
import type { ReconRow } from '@/components/finance/ReconciliationTable'
import { RECON_SAMPLE, RECON_SAMPLE_SUMMARY } from './sample-data'

const LIST_SIZE = 12

const STATUS: Record<PaymentStatus, ReconRow['status']> = {
  pending: { label: 'Menunggu', tone: 'warning', icon: 'clock' },
  settlement: { label: 'Berhasil', tone: 'success', icon: 'check' },
  expire: { label: 'Kedaluwarsa', tone: 'neutral', icon: 'close' },
  deny: { label: 'Ditolak', tone: 'danger', icon: 'close' },
  cancel: { label: 'Dibatalkan', tone: 'neutral', icon: 'close' },
  failure: { label: 'Gagal', tone: 'danger', icon: 'alert' },
  refund: { label: 'Dikembalikan', tone: 'neutral', icon: 'receipt' },
}
/** A double or late payment (payments.details.needsRefund): money arrived that no open order owns. */
const NEEDS_REFUND: ReconRow['status'] = { label: 'Perlu refund', tone: 'danger', icon: 'alert' }

export interface Reconciliation {
  /** True = the design's sample rows (the payments table is empty). */
  sample: boolean
  rows: ReconRow[]
  summary: { tone: PillTone; text: string }[]
}

/**
 * The newest payment attempts from `payments` once any exist, otherwise the design's sample rows.
 * ponytail: real rows have no gateway fee, net or settlement date yet (the Midtrans settlement report is not synced), so those cells stay empty.
 */
export async function loadReconciliation(): Promise<Reconciliation> {
  const needsRefund = sql<boolean>`coalesce(${payments.details}->>'needsRefund' = 'true', false)`
  const [rows, [count]] = await Promise.all([
    db
      .select({
        orderNumber: orders.number,
        providerOrderId: payments.providerOrderId,
        provider: payments.provider,
        method: payments.method,
        status: payments.status,
        gross: payments.grossIdr,
        createdAt: payments.createdAt,
        needsRefund,
      })
      .from(payments)
      .innerJoin(orders, eq(orders.id, payments.orderId))
      .orderBy(desc(payments.createdAt))
      .limit(LIST_SIZE),
    db
      .select({
        all: sql<number>`count(*)::int`,
        settled: sql<number>`(count(*) filter (where ${payments.status} = 'settlement' and not ${needsRefund}))::int`,
        refund: sql<number>`(count(*) filter (where ${needsRefund}))::int`,
        pending: sql<number>`(count(*) filter (where ${payments.status} = 'pending'))::int`,
      })
      .from(payments),
  ])

  if (count.all === 0) return { sample: true, rows: RECON_SAMPLE, summary: RECON_SAMPLE_SUMMARY }
  return {
    sample: false,
    rows: rows.map((r) => ({
      id: r.providerOrderId ?? r.orderNumber,
      when: formatDateID(r.createdAt, 'datetime'),
      method: paymentLabel(r.method),
      via: r.provider === 'midtrans' ? 'Midtrans' : 'Simulasi',
      gross: r.gross,
      fee: null,
      settlement: null,
      status: r.needsRefund ? NEEDS_REFUND : STATUS[r.status],
    })),
    summary: [
      { tone: 'success', text: `${count.settled} berhasil` },
      { tone: 'danger', text: `${count.refund} perlu refund` },
      { tone: 'warning', text: `${count.pending} menunggu bayar` },
    ],
  }
}
