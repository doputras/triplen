import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@triplen/ui'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { EmptyState } from '@/components/admin/EmptyState'
import { FilterTabs } from '@/components/admin/FilterTabs'
import { Panel } from '@/components/admin/Panel'
import { SearchBox } from '@/components/admin/SearchBox'
import { formatNumber } from '@/components/admin/format'
import { OrdersTable } from '@/components/orders/OrdersTable'
import { ORDER_TABS, canPrintLabel } from '@/components/orders/status'
import { PageHeader } from '@/components/shell/PageHeader'
import { FULFILMENT_ROLES, hasRole, requireStaff } from '@/lib/auth'
import { listOrders, PAGE_SIZE, tabCounts } from './data'

export const metadata: Metadata = { title: 'Pesanan' }

type SearchParams = { status?: string; q?: string; hal?: string }

const href = (status: string, q: string, page = 1) => {
  const p = new URLSearchParams()
  if (status !== 'semua') p.set('status', status)
  if (q) p.set('q', q)
  if (page > 1) p.set('hal', String(page))
  const s = p.toString()
  return s ? `/pesanan?${s}` : '/pesanan'
}

export default async function OrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const staff = await requireStaff()
  const canFulfil = hasRole(staff.role, FULFILMENT_ROLES)
  const sp = await searchParams
  const tab = ORDER_TABS.find((t) => t.key === sp.status) ?? ORDER_TABS[0]
  const q = (sp.q ?? '').trim().slice(0, 60)
  const page = Math.max(1, Math.floor(Number(sp.hal)) || 1)

  const [{ rows, total }, counts] = await Promise.all([listOrders({ statuses: tab.statuses, q, page }), tabCounts()])
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const neverAnyOrders = counts.semua === 0

  return (
    <>
      <PageHeader
        eyebrow="Toko"
        title="Pesanan"
        actions={
          <>
            <SearchBox action="/pesanan" label="Cari pesanan" placeholder="Nomor, nama, atau WhatsApp" defaultValue={q} keep={{ status: tab.key === 'semua' ? undefined : tab.key }} />
            {canFulfil && (
              <Button href="/pesanan/baru" size="sm">
                Pesanan manual
              </Button>
            )}
          </>
        }
      />

      <Panel
        flush
        title="Daftar pesanan"
        titleHidden
        toolbar={<FilterTabs label="Saring pesanan" tabs={ORDER_TABS.map((t) => ({ label: t.label, href: href(t.key, q), count: counts[t.key], active: t.key === tab.key }))} />}
      >
        {rows.length === 0 ? (
          neverAnyOrders ? (
            <EmptyState title="Belum ada pesanan">Pesanan dari toko muncul di sini setelah pelanggan checkout. Pesanan yang sudah dibayar masuk ke tab Perlu dikemas.</EmptyState>
          ) : (
            <EmptyState
              title={q ? `Tidak ada pesanan untuk "${q}"` : `Tidak ada pesanan di ${tab.label}`}
              action={
                <Button href={href(tab.key, '')} variant="secondary" size="sm">
                  {q ? 'Hapus pencarian' : 'Lihat semua pesanan'}
                </Button>
              }
            >
              {q ? 'Coba nomor pesanan, nama pelanggan, atau nomor WhatsApp yang lain.' : 'Pesanan dengan status ini akan muncul di sini.'}
            </EmptyState>
          )
        ) : (
          // A plain GET form: the ticked checkboxes become /pesanan/label?n=…&n=…, so labels download without JavaScript.
          <form method="get" action="/pesanan/label">
            <OrdersTable rows={rows} />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-body-sm text-ink-muted">
              <span className="flex flex-wrap items-center gap-3">
                {canFulfil && rows.some(canPrintLabel) && (
                  <Button type="submit" variant="secondary" size="sm">
                    <AdminIcon name="download" size={16} />
                    Unduh label terpilih
                  </Button>
                )}
                <span className="tabular-nums">
                  {formatNumber(total)} pesanan · halaman {page} dari {pages}
                </span>
              </span>
              <span className="flex gap-4 font-semibold">
                {page > 1 && <Link href={href(tab.key, q, page - 1)}>Sebelumnya</Link>}
                {page < pages && <Link href={href(tab.key, q, page + 1)}>Berikutnya</Link>}
              </span>
            </div>
          </form>
        )}
      </Panel>
    </>
  )
}
