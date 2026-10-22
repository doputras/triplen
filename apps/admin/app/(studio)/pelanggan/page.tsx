import type { Metadata } from 'next'
import { Button } from '@triplen/ui'
import { cx } from '@/components/admin/cx'
import { EmptyState } from '@/components/admin/EmptyState'
import { FilterTabs } from '@/components/admin/FilterTabs'
import { KpiCard, KpiGrid } from '@/components/admin/KpiCard'
import { Panel } from '@/components/admin/Panel'
import { SampleDataLabel } from '@/components/admin/SampleDataLabel'
import { SearchBox } from '@/components/admin/SearchBox'
import { StatusPill } from '@/components/admin/StatusPill'
import { CustomerList } from '@/components/crm/CustomerList'
import { CustomerProfile } from '@/components/crm/CustomerProfile'
import { matchesQuery, SEGMENT_TABS } from '@/components/crm/segments'
import { PageHeader } from '@/components/shell/PageHeader'
import { requireStaff } from '@/lib/auth'
import { loadCrm } from './data'

export const metadata: Metadata = { title: 'Pelanggan' }

type SearchParams = { seg?: string; q?: string; c?: string }

const href = ({ seg, q, c }: { seg?: string; q?: string; c?: string }) => {
  const p = new URLSearchParams()
  if (seg && seg !== 'semua') p.set('seg', seg)
  if (q) p.set('q', q)
  if (c) p.set('c', c)
  const s = p.toString()
  return s ? `/pelanggan?${s}` : '/pelanggan'
}

export default async function CustomersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireStaff()
  const sp = await searchParams
  const tab = SEGMENT_TABS.find((t) => t.key === sp.seg) ?? SEGMENT_TABS[0]
  const q = (sp.q ?? '').trim().slice(0, 60)
  const { sample, customers, counts, kpis } = await loadCrm()

  const list = customers.filter((c) => (!tab.segment || c.segment === tab.segment) && matchesQuery(c, q))
  const picked = list.find((c) => c.id === sp.c)
  const profile = picked ?? list[0]
  const here = { seg: tab.key, q }

  return (
    <>
      <PageHeader
        eyebrow="CRM"
        title="Pelanggan"
        actions={
          <>
            {sample && <SampleDataLabel />}
            <SearchBox action="/pelanggan" label="Cari pelanggan" placeholder="Nama, nomor WA, kota" defaultValue={q} keep={{ seg: tab.key === 'semua' ? undefined : tab.key }} />
            {/* ponytail: exporting an audience needs the Meta Marketing API (custom audience upload) plus consent handling. */}
            <Button variant="secondary" size="sm" disabled>
              Ekspor ke Meta Audience
              <StatusPill size="sm" tone="plum">
                Segera
              </StatusPill>
            </Button>
          </>
        }
      />

      <KpiGrid cols={4} label="Ringkasan pelanggan">
        <KpiCard label="Total pelanggan" value={kpis.total} sub={kpis.totalSub} />
        <KpiCard label="Belanja ulang" value={kpis.repeat} sub="pelanggan beli 2× atau lebih" />
        <KpiCard label="Nilai seumur hidup rata-rata" value={kpis.ltv} sub={kpis.ltvSub} />
        <KpiCard label="Berisiko pergi" value={kpis.risk} sub="tidak belanja lebih dari 90 hari" tone="danger" />
      </KpiGrid>

      <div className="flex flex-wrap items-start gap-4">
        <Panel
          flush
          title="Daftar pelanggan"
          titleHidden
          className={cx('flex-[999_1_560px]', picked && 'max-[860px]:hidden')}
          toolbar={<FilterTabs label="Segmen" tabs={SEGMENT_TABS.map((t) => ({ label: t.label, href: href({ seg: t.key, q }), count: counts[t.key], active: t.key === tab.key }))} />}
        >
          {list.length ? (
            <CustomerList customers={list} selectedId={profile?.id} hrefFor={(id) => href({ ...here, c: id })} />
          ) : (
            <EmptyState
              icon="crm"
              title={q ? `Tidak ada pelanggan untuk "${q}"` : 'Belum ada pelanggan di segmen ini'}
              action={
                <Button href={href({ seg: q ? tab.key : 'semua' })} variant="secondary" size="sm">
                  {q ? 'Hapus pencarian' : 'Lihat semua pelanggan'}
                </Button>
              }
            >
              {q ? 'Coba nama, kota, atau nomor WhatsApp yang lain.' : 'Pelanggan masuk ke segmen ini setelah memenuhi syaratnya.'}
            </EmptyState>
          )}
        </Panel>

        {profile && <CustomerProfile customer={profile} listHref={href(here)} className={cx(!picked && 'max-[860px]:hidden')} />}
      </div>
    </>
  )
}
