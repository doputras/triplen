import type { Metadata } from 'next'
import Link from 'next/link'
import { Button } from '@triplen/ui'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { Panel } from '@/components/admin/Panel'
import { StatusPill } from '@/components/admin/StatusPill'
import { formatPhone } from '@/components/admin/format'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { listPartners, type PartnerRow } from './data'

export const metadata: Metadata = { title: 'Mitra' }

const GROUPS = [
  { kind: 'tailor', title: 'Penjahit', empty: 'Belum ada penjahit', countLabel: 'PO berjalan', count: (p: PartnerRow) => p.openOrders },
  { kind: 'supplier', title: 'Pemasok bahan', empty: 'Belum ada pemasok', countLabel: 'Bahan', count: (p: PartnerRow) => p.materialCount },
] as const

export default async function PartnersPage() {
  await requireStaff(STOCK_ROLES)
  const partners = await listPartners()

  return (
    <>
      <PageHeader
        eyebrow="Gudang Bandung"
        title="Produk &"
        accent="stok"
        actions={
          <Button href="/produk/mitra/baru" size="sm">
            Tambah mitra
          </Button>
        }
      />
      <ProdukTabs current="mitra" />

      {GROUPS.map((g) => {
        const rows = partners.filter((p) => p.kind === g.kind)
        const active = rows.filter((p) => p.active).length
        return (
          <Panel key={g.kind} flush title={g.title} subtitle={rows.length ? `${active} aktif${rows.length > active ? `, ${rows.length - active} nonaktif` : ''}` : undefined}>
            {rows.length === 0 ? (
              <EmptyState icon={g.kind === 'tailor' ? 'crm' : 'truck'} title={g.empty}>
                Tambahkan lewat tombol Tambah mitra.
              </EmptyState>
            ) : (
              <DataTable caption={`Daftar ${g.title.toLowerCase()}`} minWidth={600} hoverRows>
                <thead>
                  <tr>
                    <th scope="col">Nama</th>
                    <th scope="col">Area</th>
                    <th scope="col">WhatsApp</th>
                    <th scope="col" className="text-right">
                      {g.countLabel}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id} className={p.active ? undefined : 'text-ink-muted [&_a]:text-ink-muted'}>
                      <td>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <Link href={`/produk/mitra/${p.id}`} className="font-semibold">
                            {p.name}
                          </Link>
                          {!p.active && <StatusPill size="sm">Nonaktif</StatusPill>}
                        </div>
                        {p.contactName && <div className="text-ink-muted">{p.contactName}</div>}
                      </td>
                      <td>{p.area ?? '–'}</td>
                      <td>
                        {p.whatsapp ? (
                          <a href={`https://wa.me/${p.whatsapp}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold tabular-nums">
                            {formatPhone(p.whatsapp)}
                            <span className="sr-only"> (buka WhatsApp di tab baru)</span>
                          </a>
                        ) : (
                          '–'
                        )}
                      </td>
                      <td className="text-right">{g.count(p)}</td>
                    </tr>
                  ))}
                </tbody>
              </DataTable>
            )}
          </Panel>
        )
      })}
    </>
  )
}
