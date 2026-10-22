import type { Metadata } from 'next'
import Link from 'next/link'
import { BarChart } from '@/components/admin/BarChart'
import { formatIDRShort } from '@/components/admin/format'
import { KpiCard, KpiGrid } from '@/components/admin/KpiCard'
import { Panel } from '@/components/admin/Panel'
import { SampleDataLabel } from '@/components/admin/SampleDataLabel'
import { StatusPill } from '@/components/admin/StatusPill'
import { ExpenseBreakdown } from '@/components/finance/ExpenseBreakdown'
import { formatJuta } from '@/components/finance/juta'
import { ProfitLoss } from '@/components/finance/ProfitLoss'
import { ReconciliationTable } from '@/components/finance/ReconciliationTable'
import { PageHeader } from '@/components/shell/PageHeader'
import { FINANCE_ROLES, requireStaff } from '@/lib/auth'
import { loadReconciliation } from './data'
import { AVG_COGS_PER_SET, CASH, CASH_FLOW, EXPENSES, GROSS_PROFIT, NET_PROFIT, PL_ROWS, RECEIVABLES, REVENUE } from './sample-data'

export const metadata: Metadata = { title: 'Keuangan' }

const cash = CASH.bca + CASH.midtrans
const receivables = RECEIVABLES.shopee + RECEIVABLES.tokopedia
const percent = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`

export default async function FinancePage() {
  await requireStaff(FINANCE_ROLES)
  const recon = await loadReconciliation()

  return (
    <>
      <PageHeader eyebrow="Oktober 2026 · berjalan" title="Keuangan" />

      <KpiGrid cols={4} sample label="Ringkasan keuangan">
        <KpiCard size="lg" tone="dark" label="Kas & bank" value={formatIDRShort(cash)} sub={`BCA ${formatIDRShort(CASH.bca)} · saldo Midtrans ${formatIDRShort(CASH.midtrans)}`} />
        <KpiCard size="lg" label="Laba bersih (MTD)" value={formatIDRShort(NET_PROFIT)} sub={`${percent(NET_PROFIT, REVENUE)} dari pendapatan bersih`} />
        <KpiCard size="lg" label="Margin kotor" value={percent(GROSS_PROFIT, REVENUE)} sub={`HPP rata-rata ${formatIDRShort(AVG_COGS_PER_SET)} per set`} />
        <KpiCard
          size="lg"
          label="Piutang marketplace"
          value={formatIDRShort(receivables)}
          sub={`Shopee ${formatIDRShort(RECEIVABLES.shopee)} · Tokopedia ${formatIDRShort(RECEIVABLES.tokopedia)}`}
        />
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 min-[1001px]:grid-cols-3">
        <Panel
          className="min-[1001px]:col-span-2"
          title="Arus kas mingguan"
          subtitle="Masuk, keluar, dan saldo akhir minggu"
          action={
            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-caption text-ink-muted">
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-xs bg-success" />
                Masuk
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="size-2.5 rounded-xs bg-danger/45" />
                Keluar
              </span>
              <span className="flex items-center gap-1.5">
                <span aria-hidden="true" className="h-0.5 w-3.5 bg-plum" />
                Saldo
              </span>
              <SampleDataLabel />
            </div>
          }
        >
          <BarChart
            groups={CASH_FLOW.labels.map((label, i) => ({ label, values: [CASH_FLOW.inflow[i], CASH_FLOW.outflow[i]] }))}
            series={[
              { name: 'Masuk', tone: 'success' },
              { name: 'Keluar', tone: 'danger-light' },
            ]}
            max={30}
            ticks={[0, 10, 20, 30]}
            formatTick={(v) => `${v} jt`}
            line={{ values: CASH_FLOW.balance, min: 90, max: 155, endLabel: formatIDRShort(cash) }}
            ariaLabel="Arus kas delapan minggu terakhir, saldo naik dari 96 juta ke 148,6 juta"
          />
          <p className="m-0 mt-1 text-caption text-ink-muted">Batang memakai skala kiri (juta per minggu). Garis saldo memakai skala sendiri.</p>
        </Panel>

        <Panel title="Laba rugi ringkas" action={<SampleDataLabel />}>
          <ProfitLoss rows={PL_ROWS} />
          <Link href="/akuntansi" className="mt-3 inline-flex min-h-11 items-center text-body-sm font-semibold">
            Lihat laporan lengkap di Akuntansi
          </Link>
        </Panel>
      </div>

      <Panel
        flush
        title="Rekonsiliasi payment gateway"
        subtitle={
          recon.sample
            ? 'Transaksi Midtrans dicocokkan otomatis dengan pesanan dan mutasi BCA'
            : 'Percobaan pembayaran terbaru dari Midtrans. Biaya gateway, neto dan settlement terisi setelah sinkron settlement tersambung.'
        }
        action={
          <div className="flex flex-wrap items-center gap-2 self-start">
            {recon.summary.map((s) => (
              <StatusPill key={s.text} tone={s.tone}>
                {s.text}
              </StatusPill>
            ))}
            {recon.sample && <SampleDataLabel />}
          </div>
        }
      >
        <ReconciliationTable rows={recon.rows} />
      </Panel>

      <Panel
        title="Pengeluaran per kategori"
        action={
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-body-sm text-ink-muted tabular-nums">Total {formatJuta(EXPENSES.reduce((n, e) => n + e.amount, 0))} termasuk HPP</span>
            <SampleDataLabel />
          </div>
        }
      >
        <ExpenseBreakdown expenses={EXPENSES} />
      </Panel>
    </>
  )
}
