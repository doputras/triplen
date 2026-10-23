import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Button, formatIDR } from '@triplen/ui'
import { isUuid } from '@triplen/db'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { ProgressBar } from '@/components/admin/ProgressBar'
import { StatusPill } from '@/components/admin/StatusPill'
import { KIND_LABEL, formatQty } from '@/components/inventory/materials'
import { MaterialForm } from '@/components/inventory/MaterialForm'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { PageHeader } from '@/components/shell/PageHeader'
import { FINANCE_ROLES, STOCK_ROLES, hasRole, requireStaff } from '@/lib/auth'
import { storeAsset } from '@/lib/store-url'
import { setMaterialActive } from '../actions'
import { getMaterial, listSupplierOptions } from '../data'

type Props = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: 'Ubah bahan' }

export default async function EditMaterialPage({ params }: Props) {
  const staff = await requireStaff(STOCK_ROLES)
  const { id } = await params
  const material = isUuid(id) ? await getMaterial(id) : undefined
  if (!material) notFound()
  const suppliers = await listSupplierOptions(material.supplierId)
  const showMoney = hasRole(staff.role, FINANCE_ROLES) // unit cost is for the finance roles

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="bahan" />
      <Link href="/produk/bahan" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua bahan
      </Link>
      <div className="grid grid-cols-1 items-start gap-4 min-[1001px]:grid-cols-[minmax(0,1fr)_360px]">
        {/* The stock movements (Terima bahan, Kirim ke penjahit, Stok opname) go in this column, under the form. */}
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title={material.name} subtitle={KIND_LABEL[material.kind]} action={!material.active && <StatusPill size="sm">Nonaktif</StatusPill>}>
            <MaterialForm
              suppliers={suppliers}
              material={{
                id: material.id,
                unit: material.unit,
                swatchSrc: material.swatch ? storeAsset(material.swatch) : '',
                values: {
                  name: material.name,
                  kind: material.kind,
                  swatch: material.swatch ?? '',
                  reorderBelow: material.reorderBelow === null ? '' : String(material.reorderBelow).replace('.', ','),
                  supplierId: material.supplierId ?? '',
                  note: material.note ?? '',
                },
              }}
            />
          </Panel>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel
            title="Stok"
            action={
              material.low && (
                <StatusPill tone="danger" size="sm" icon="alert">
                  Menipis
                </StatusPill>
              )
            }
          >
            <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-3 gap-y-2 text-body-sm">
              <dt className="text-ink-muted">Di tangan</dt>
              <dd className={material.low ? 'm-0 text-right font-semibold text-danger' : 'm-0 text-right font-semibold'}>{formatQty(material.onHand, material.unit)}</dd>
              <dt className="text-ink-muted">Cukup untuk</dt>
              <dd className="m-0 text-right font-semibold">{material.sets === null ? 'Belum ada resep aktif' : `±${material.sets} set`}</dd>
              {material.reorderBelow !== null && (
                <>
                  <dt className="text-ink-muted">Batas menipis</dt>
                  <dd className="m-0 text-right">{formatQty(material.reorderBelow, material.unit)}</dd>
                </>
              )}
              {showMoney && (
                <>
                  <dt className="text-ink-muted">Harga rata-rata</dt>
                  <dd className="m-0 text-right tabular-nums">{material.unitCostIdr > 0 ? `${formatIDR(material.unitCostIdr)} / ${material.unit}` : 'Belum ada pembelian'}</dd>
                </>
              )}
            </dl>
            {material.level !== null && <ProgressBar value={material.level} tone={material.low ? 'danger' : 'plum'} className="mt-3" />}
            <p className="mt-3 mb-0 text-body-sm text-ink-muted">Stok berubah lewat pencatatan bahan masuk, bahan keluar dan stok opname, bukan dari formulir ini.</p>
          </Panel>
          <Panel title={material.active ? 'Nonaktifkan bahan' : 'Aktifkan lagi'}>
            <form action={setMaterialActive} className="flex flex-col gap-4">
              <input type="hidden" name="id" value={material.id} />
              <input type="hidden" name="active" value={String(!material.active)} />
              <p className="m-0 text-body-sm text-ink-muted">
                {material.active
                  ? 'Bahan nonaktif tidak muncul di pilihan resep baru. Datanya dan riwayat stoknya tetap tersimpan, dan kamu bisa mengaktifkannya lagi kapan saja.'
                  : 'Bahan ini nonaktif, jadi tidak muncul di pilihan resep baru. Aktifkan lagi kalau kamu memakainya.'}
              </p>
              <Button type="submit" variant="secondary">
                {material.active ? 'Nonaktifkan' : 'Aktifkan lagi'}
              </Button>
            </form>
          </Panel>
        </div>
      </div>
    </>
  )
}
