import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isUuid } from '@triplen/db'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { EmptyState } from '@/components/admin/EmptyState'
import { Panel } from '@/components/admin/Panel'
import { ProductThumb } from '@/components/admin/ProductThumb'
import { StatusPill } from '@/components/admin/StatusPill'
import { CollectionForm } from '@/components/inventory/CollectionForm'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { getCollection, listCollectionSets } from '../data'

type Props = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: 'Ubah koleksi' }

const SET_STATUS = { active: { label: 'Aktif', tone: 'success' }, draft: { label: 'Draf', tone: 'neutral' }, archived: { label: 'Diarsipkan', tone: 'neutral' } } as const

export default async function EditCollectionPage({ params }: Props) {
  await requireStaff(STOCK_ROLES)
  const { id } = await params
  const collection = isUuid(id) ? await getCollection(id) : undefined
  if (!collection) notFound()
  const sets = await listCollectionSets(collection.id)
  // The store shows a collection only while it is live and has at least one active set.
  const hidden =
    collection.status === 'draft'
      ? 'Koleksi ini masih draf, jadi tidak tampil di toko, begitu juga set di dalamnya.'
      : sets.some((s) => s.status === 'active')
        ? null
        : 'Koleksi ini live, tapi belum punya set aktif, jadi belum tampil di toko.'

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="koleksi" />
      <Link href="/produk/koleksi" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua koleksi
      </Link>
      <div className="grid grid-cols-1 items-start gap-4 min-[1001px]:grid-cols-[minmax(0,1fr)_360px]">
        <Panel
          title={collection.name}
          subtitle={`N° ${collection.number}`}
          action={collection.status === 'live' ? <StatusPill tone="success" size="sm">Live</StatusPill> : <StatusPill size="sm">Draf</StatusPill>}
        >
          <CollectionForm
            collection={{
              id: collection.id,
              values: {
                name: collection.name,
                slug: collection.slug,
                number: collection.number,
                eyebrow: collection.eyebrow,
                headline: collection.headline,
                headlineAccent: collection.headlineAccent ?? '',
                blurb: collection.blurb ?? '',
                ctaLabel: collection.ctaLabel,
                status: collection.status,
                sortOrder: String(collection.sortOrder),
              },
            }}
          />
        </Panel>
        <div className="flex flex-col gap-4">
          <Panel title="Banner sekarang" subtitle="Foto baru yang kamu pilih di formulir menggantikannya.">
            <ProductThumb image={collection.image} width={160} />
          </Panel>
          <Panel flush title="Set di koleksi ini" subtitle="Set dimasukkan ke koleksi dari halaman set.">
            {hidden && <p className="m-0 border-t border-line px-5 py-3 text-body-sm text-ink-muted">{hidden}</p>}
            {sets.length === 0 ? (
              <EmptyState icon="products" title="Belum ada set">
                Pilih koleksi ini di halaman set untuk memasukkannya ke sini.
              </EmptyState>
            ) : (
              <ul className="m-0 list-none p-0">
                {sets.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-3 border-t border-line px-5">
                    <Link href={`/produk/set/${s.id}`} className="inline-flex min-h-11 items-center font-semibold">
                      {s.name}
                    </Link>
                    <StatusPill tone={SET_STATUS[s.status].tone} size="sm">
                      {SET_STATUS[s.status].label}
                    </StatusPill>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}
