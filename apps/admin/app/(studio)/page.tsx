import type { Metadata } from 'next'
import { FINANCE_ROLES, hasRole, requireStaff } from '@/lib/auth'
import { KpiCard, KpiGrid } from '@/components/admin/KpiCard'
import { formatDateID, greetingID } from '@/components/admin/format'
import { AttentionPanel } from '@/components/overview/AttentionPanel'
import { BestSellersPanel } from '@/components/overview/BestSellersPanel'
import { ChannelPanel } from '@/components/overview/ChannelPanel'
import { FeedPanel } from '@/components/overview/FeedPanel'
import { PhoneOverview } from '@/components/overview/PhoneOverview'
import { PipelinePanel } from '@/components/overview/PipelinePanel'
import { RevenuePanel } from '@/components/overview/RevenuePanel'
import { PageHeader } from '@/components/shell/PageHeader'
import { bestSellers, pipelineCounts, recentOrders } from './data'
import { KPIS } from './sample-data'

export const metadata: Metadata = { title: 'Ringkasan' }

export default async function OverviewPage() {
  const staff = await requireStaff()
  const showMoney = hasRole(staff.role, FINANCE_ROLES)
  const [counts, recent, best] = await Promise.all([pipelineCounts(), recentOrders(), bestSellers()])
  const now = new Date()

  return (
    <>
      <PageHeader eyebrow={formatDateID(now, 'long')} title={`${greetingID(now)},`} accent={`${staff.name.split(' ')[0]}.`} mobileHero />

      <PhoneOverview toPack={counts.paid ?? 0} recent={recent} showMoney={showMoney} />

      <div className="hidden flex-col gap-[22px] min-[860px]:flex">
        <KpiGrid cols={5} sample label="Angka bulan ini">
          {KPIS.map((k) => (
            <KpiCard key={k.label} label={k.label} value={k.value} delta={k.delta} spark={k.spark} />
          ))}
        </KpiGrid>

        <div className="grid grid-cols-1 gap-4 min-[1001px]:grid-cols-3">
          <RevenuePanel />
          <ChannelPanel />
        </div>

        <div className="grid grid-cols-1 gap-4 min-[1001px]:grid-cols-3">
          <AttentionPanel />
          <PipelinePanel counts={counts} />
          <FeedPanel />
        </div>

        <BestSellersPanel rows={best.rows} anySales={best.anySales} showMoney={showMoney} />
      </div>
    </>
  )
}
