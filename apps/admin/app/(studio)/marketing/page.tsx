import type { Metadata } from 'next'
import { formatIDR } from '@triplen/ui'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { formatIDRShort, formatNumber } from '@/components/admin/format'
import { KpiCard, KpiGrid } from '@/components/admin/KpiCard'
import { Panel } from '@/components/admin/Panel'
import { SampleDataLabel } from '@/components/admin/SampleDataLabel'
import { StatusPill } from '@/components/admin/StatusPill'
import { AdCreatives } from '@/components/marketing/AdCreatives'
import { CampaignTable, type CampaignRow } from '@/components/marketing/CampaignTable'
import { Funnel } from '@/components/marketing/Funnel'
import { SpendRevenueChart } from '@/components/marketing/SpendRevenueChart'
import { PageHeader } from '@/components/shell/PageHeader'
import { requireStaff } from '@/lib/auth'
import { AD_ACCOUNT, ADS_MANAGER_URL, AUDIENCES, CAMPAIGNS, CREATIVES, FUNNEL, FUNNEL_NOTE, KPIS, MATCH_QUALITY, PERIOD, WEEKS } from './sample-data'

export const metadata: Metadata = { title: 'Marketing & Meta Ads' }

const oneDecimal = (n: number) => n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

const campaignRows: CampaignRow[] = CAMPAIGNS.map((c) => ({
  id: c.name,
  name: c.name,
  goal: c.goal,
  paused: Boolean(c.paused),
  budget: formatIDR(c.budget),
  spend: formatIDRShort(c.spend, 2),
  result: `${formatNumber(c.results)} ${c.unit}`,
  costPerResult: formatIDR(c.costPerResult),
  roas: `${oneDecimal(c.roas)}×`,
  roasTone: c.roas >= 4 ? 'success' : c.roas >= 2.5 ? 'neutral' : 'danger',
}))

export default async function MarketingPage() {
  await requireStaff()

  return (
    <>
      <PageHeader
        eyebrow="Pertumbuhan"
        title="Marketing &"
        accent="Meta Ads"
        actions={
          <>
            {/* ponytail: sample sync status. Real: the Meta Marketing API ad account's last successful insights pull. */}
            <div className="flex min-h-10 flex-wrap items-center gap-x-2.5 gap-y-1 rounded-sm bg-linen-raised px-3 py-1.5 text-body-sm inset-ring-1 inset-ring-line">
              <span aria-hidden="true" className="size-2 rounded-full bg-success" />
              <span>
                <strong>{AD_ACCOUNT.name}</strong> · Ad account {AD_ACCOUNT.account}
              </span>
              <span className="text-ink-muted">{AD_ACCOUNT.lastSync}</span>
              <SampleDataLabel />
            </div>
            <span className="text-body-sm font-semibold text-ink-muted tabular-nums">Periode {PERIOD}</span>
            <a
              href={ADS_MANAGER_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 rounded-sm border-[1.5px] border-transparent bg-plum px-3.5 text-body-sm font-semibold tracking-[.01em] text-on-plum no-underline transition-colors duration-200 ease-calm hover:bg-plum-deep hover:text-on-plum-deep"
            >
              Buka Ads Manager
              <AdminIcon name="external" size={14} strokeWidth={1.6} />
              <span className="sr-only">(tab baru)</span>
            </a>
          </>
        }
      />

      <KpiGrid cols={6} sample label="Ringkasan iklan">
        {KPIS.map((k) => (
          <KpiCard key={k.label} size="sm" {...k} />
        ))}
      </KpiGrid>

      <div className="grid grid-cols-1 gap-4 min-[1001px]:grid-cols-3">
        <Panel
          className="min-[1001px]:col-span-2"
          title="Dari iklan sampai bayar"
          subtitle="Meta Pixel + Conversions API, dicocokkan dengan pembayaran Midtrans"
          action={
            <div className="flex flex-wrap items-center gap-2 self-start">
              <StatusPill tone="success">{MATCH_QUALITY}</StatusPill>
              <SampleDataLabel />
            </div>
          }
        >
          <Funnel steps={FUNNEL} />
          <p className="m-0 mt-3.5 text-body-sm text-ink-muted">
            Paling banyak hilang di <strong className="text-ink">{FUNNEL_NOTE.where}</strong> ({FUNNEL_NOTE.share}). {FUNNEL_NOTE.rest}
          </p>
        </Panel>

        <Panel title="Biaya iklan vs pendapatan" action={<SampleDataLabel />}>
          <div className="mb-2.5 flex gap-3.5 text-caption text-ink-muted">
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-xs bg-plum/30" />
              Biaya
            </span>
            <span className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2.5 rounded-xs bg-plum" />
              Pendapatan
            </span>
          </div>
          <SpendRevenueChart weeks={WEEKS} ariaLabel="Pendapatan mingguan dari iklan sekitar empat kali biaya iklan" />
        </Panel>
      </div>

      <Panel
        flush
        title="Kampanye"
        subtitle="Jeda dan lanjutkan dari sini. Perubahan dikirim ke Meta setelah akun iklan tersambung."
        action={<SampleDataLabel className="self-start" />}
      >
        <CampaignTable rows={campaignRows} />
      </Panel>

      <div className="grid grid-cols-1 gap-4 min-[1001px]:grid-cols-3">
        <Panel className="min-[1001px]:col-span-2" title="Materi iklan terbaik" action={<SampleDataLabel />}>
          <AdCreatives creatives={CREATIVES} />
        </Panel>

        <Panel title="Audiens dari CRM" action={<SampleDataLabel />}>
          <ul className="m-0 flex list-none flex-col p-0">
            {AUDIENCES.map((a) => (
              <li key={a.name} className="flex items-center justify-between gap-2.5 border-t border-line py-2.5">
                <span>
                  <span className="block text-body-sm font-semibold">{a.name}</span>
                  <span className="block text-caption text-ink-muted tabular-nums">{a.size}</span>
                </span>
                <StatusPill tone={a.tone} className="shrink-0">
                  {a.state}
                </StatusPill>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  )
}
