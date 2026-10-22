import type { Metadata } from 'next'
import { KpiCard, KpiGrid } from '@/components/admin/KpiCard'
import { SampleDataLabel } from '@/components/admin/SampleDataLabel'
import { StatusPill } from '@/components/admin/StatusPill'
import { LeadsBoard } from '@/components/leads/LeadsBoard'
import { PageHeader } from '@/components/shell/PageHeader'
import { requireStaff } from '@/lib/auth'
import { getLeads } from './sample-data'

export const metadata: Metadata = { title: 'Leads' }

export default async function LeadsPage() {
  await requireStaff()
  const { leads, now, base } = getLeads()

  return (
    <>
      <PageHeader
        eyebrow="Pipeline"
        title="Leads"
        actions={
          <>
            <SampleDataLabel />
            <StatusPill tone="success" icon="check">
              Meta Lead Ads tersinkron · 2 menit lalu
            </StatusPill>
          </>
        }
      />

      <KpiGrid cols={4} label="Ringkasan leads">
        <KpiCard label="Leads bulan ini" value="412" sub="Meta 61% · WhatsApp 27% · IG DM 12%" />
        <KpiCard label="Jadi pembeli" value="23%" sub="95 lead · naik dari 19%" />
        <KpiCard label="Waktu balas (median)" value="18 mnt" sub="Target di bawah 30 menit" />
        <KpiCard label="Biaya per lead (Meta)" value="Rp 7.400" sub="Per pembeli: Rp 32.100" />
      </KpiGrid>

      <LeadsBoard leads={leads} now={now} base={base} />
    </>
  )
}
