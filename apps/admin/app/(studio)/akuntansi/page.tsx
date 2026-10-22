import type { Metadata } from 'next'
import { formatIDR } from '@triplen/ui'
import { AccountingTabs } from '@/components/accounting/AccountingTabs'
import { CloseChecklist } from '@/components/accounting/CloseChecklist'
import { JournalEntries } from '@/components/accounting/JournalEntries'
import { pphFinal } from '@/components/accounting/ledger'
import { ReportCards } from '@/components/accounting/ReportCards'
import { TrialBalance } from '@/components/accounting/TrialBalance'
import { SampleDataLabel } from '@/components/admin/SampleDataLabel'
import { PageHeader } from '@/components/shell/PageHeader'
import { FINANCE_ROLES, requireStaff } from '@/lib/auth'
import { CLOSE_STEPS, GROSS_SALES, JOURNAL, PPH_DEADLINE, REPORTS, TRIAL_BALANCE, TRIAL_DATE } from './sample-data'

export const metadata: Metadata = { title: 'Akuntansi' }

export default async function AccountingPage() {
  await requireStaff(FINANCE_ROLES)

  return (
    <>
      <PageHeader eyebrow="Periode Oktober 2026 · terbuka" title="Akuntansi" actions={<SampleDataLabel />} />

      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-[999_1_600px]">
          <AccountingTabs
            label="Buku"
            tabs={[
              { key: 'jurnal', label: 'Jurnal umum', panel: <JournalEntries entries={JOURNAL} /> },
              { key: 'neraca-saldo', label: 'Neraca saldo', panel: <TrialBalance rows={TRIAL_BALANCE} date={TRIAL_DATE} /> },
              { key: 'laporan', label: 'Laporan', panel: <ReportCards reports={REPORTS} /> },
            ]}
          />
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <CloseChecklist month="Oktober" steps={CLOSE_STEPS} />
          <section aria-labelledby="pajak" className="rounded-md bg-gold-soft p-[18px] text-ink">
            <h2 id="pajak" className="eyebrow m-0 mb-1.5 text-gold-ink">
              Pajak
            </h2>
            <div className="font-semibold tabular-nums">PPh final UMKM 0,5% · {formatIDR(pphFinal(GROSS_SALES))}</div>
            <div className="mt-1 text-body-sm">Dihitung dari omzet bruto Oktober. Setor paling lambat {PPH_DEADLINE}.</div>
          </section>
        </aside>
      </div>
    </>
  )
}
