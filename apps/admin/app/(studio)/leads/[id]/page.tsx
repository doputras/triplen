import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { ProductThumb } from '@/components/admin/ProductThumb'
import { SampleDataLabel } from '@/components/admin/SampleDataLabel'
import { LeadDetail } from '@/components/leads/LeadDetail'
import { requireStaff } from '@/lib/auth'
import { getLead } from '../sample-data'

type Props = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = getLead((await params).id)
  return { title: found ? `Lead ${found.lead.name}` : 'Lead' }
}

export default async function LeadPage({ params }: Props) {
  await requireStaff()
  const found = getLead((await params).id)
  if (!found) notFound()
  const { lead, now } = found

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/leads" className="inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold">
          <AdminIcon name="arrow-left" size={16} />
          Semua leads
        </Link>
        <SampleDataLabel />
      </div>
      <LeadDetail lead={lead} now={now} adThumb={lead.adImage ? <ProductThumb image={lead.adImage} width={48} /> : undefined} />
    </>
  )
}
