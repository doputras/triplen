import type { Metadata } from 'next'
import Link from 'next/link'
import { Button, PatternSwatch } from '@triplen/ui'
import { DataTable } from '@/components/admin/DataTable'
import { EmptyState } from '@/components/admin/EmptyState'
import { Panel } from '@/components/admin/Panel'
import { ProgressBar } from '@/components/admin/ProgressBar'
import { StatusPill } from '@/components/admin/StatusPill'
import { KIND_LABEL, formatQty } from '@/components/inventory/materials'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { storeAsset } from '@/lib/store-url'
import { listMaterials } from './data'

export const metadata: Metadata = { title: 'Bahan' }

export default async function MaterialsPage() {
  await requireStaff(STOCK_ROLES)
  const rows = await listMaterials()
  const low = rows.filter((m) => m.active && m.low).length

  return (
    <>
      <PageHeader
        eyebrow="Gudang Bandung"
        title="Produk &"
        accent="stok"
        actions={
          <Button href="/produk/bahan/baru" size="sm">
            Tambah bahan
          </Button>
        }
      />
      <ProdukTabs current="bahan" />

      <Panel
        flush
        title="Bahan baku & trim"
        subtitle={rows.length ? `${rows.length} bahan${low ? `, ${low} menipis` : ''}. Angka cukup memperkirakan berapa set dari stok ini, memakai ukuran M di set aktif.` : undefined}
      >
        {rows.length === 0 ? (
          <EmptyState icon="package-alert" title="Belum ada bahan">
            Tambahkan kain, trim dan aksesori lewat tombol Tambah bahan. Stoknya dicatat dari halaman bahan.
          </EmptyState>
        ) : (
          <DataTable caption="Daftar bahan" minWidth={760} hoverRows>
            <thead>
              <tr>
                <th scope="col">Bahan</th>
                <th scope="col">Jenis</th>
                <th scope="col" className="text-right">
                  Stok
                </th>
                <th scope="col">Cukup</th>
                <th scope="col">Level</th>
                <th scope="col">Pemasok</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((m) => (
                <tr key={m.id} className={m.active ? undefined : 'text-ink-muted [&_a]:text-ink-muted'}>
                  <td>
                    <div className="flex items-center gap-3">
                      {m.swatch ? <PatternSwatch swatch={storeAsset(m.swatch)} size={28} label={`Contoh kain ${m.name}`} /> : <span aria-hidden="true" className="size-[30px] shrink-0" />}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Link href={`/produk/bahan/${m.id}`} className="inline-flex min-h-11 items-center font-semibold">
                          {m.name}
                        </Link>
                        {!m.active && <StatusPill size="sm">Nonaktif</StatusPill>}
                      </div>
                    </div>
                  </td>
                  <td>{KIND_LABEL[m.kind]}</td>
                  <td className="text-right">
                    <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-1">
                      {m.low && (
                        <StatusPill tone="danger" size="sm" icon="alert">
                          Menipis
                        </StatusPill>
                      )}
                      <span className={m.low ? 'font-semibold text-danger' : 'font-semibold'}>{formatQty(m.onHand, m.unit)}</span>
                    </div>
                  </td>
                  <td className="whitespace-nowrap">{m.sets === null ? '–' : `cukup ±${m.sets} set`}</td>
                  <td className="w-32">{m.level === null ? '–' : <ProgressBar value={m.level} tone={m.low ? 'danger' : 'plum'} />}</td>
                  <td>{m.supplierName ?? '–'}</td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        )}
      </Panel>
    </>
  )
}
