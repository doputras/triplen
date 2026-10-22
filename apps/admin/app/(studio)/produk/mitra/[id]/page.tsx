import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button } from '@triplen/ui'
import { isUuid } from '@triplen/db'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { StatusPill } from '@/components/admin/StatusPill'
import { formatPhone } from '@/components/admin/format'
import { PartnerForm } from '@/components/inventory/PartnerForm'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { setPartnerActive } from '../actions'
import { getPartner } from '../data'

type Props = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: 'Ubah mitra' }

export default async function EditPartnerPage({ params }: Props) {
  await requireStaff(STOCK_ROLES)
  const { id } = await params
  const partner = isUuid(id) ? await getPartner(id) : undefined
  if (!partner) notFound()
  const kindLabel = partner.kind === 'tailor' ? 'Penjahit' : 'Pemasok bahan'

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="mitra" />
      <Link href="/produk/mitra" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua mitra
      </Link>
      <div className="grid grid-cols-1 items-start gap-4 min-[1001px]:grid-cols-[minmax(0,1fr)_360px]">
        <Panel
          title={partner.name}
          subtitle={kindLabel}
          action={!partner.active && <StatusPill size="sm">Nonaktif</StatusPill>}
        >
          <PartnerForm
            partner={{
              id: partner.id,
              values: {
                kind: partner.kind,
                name: partner.name,
                contactName: partner.contactName ?? '',
                whatsapp: partner.whatsapp ? formatPhone(partner.whatsapp) : '',
                area: partner.area ?? '',
                note: partner.note ?? '',
              },
            }}
          />
        </Panel>
        <Panel title={partner.active ? 'Nonaktifkan mitra' : 'Aktifkan lagi'}>
          <form action={setPartnerActive} className="flex flex-col gap-4">
            <input type="hidden" name="id" value={partner.id} />
            <input type="hidden" name="active" value={String(!partner.active)} />
            <p className="m-0 text-body-sm text-ink-muted">
              {partner.active
                ? 'Mitra nonaktif tidak muncul di pilihan penjahit atau pemasok. Datanya dan riwayat produksinya tetap tersimpan, dan kamu bisa mengaktifkannya lagi kapan saja.'
                : 'Mitra ini nonaktif, jadi tidak muncul di pilihan penjahit atau pemasok. Aktifkan lagi kalau kamu bekerja sama dengannya.'}
            </p>
            <Button type="submit" variant="secondary">
              {partner.active ? 'Nonaktifkan' : 'Aktifkan lagi'}
            </Button>
          </form>
        </Panel>
      </div>
    </>
  )
}
