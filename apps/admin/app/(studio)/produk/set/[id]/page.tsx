import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { isUuid } from '@triplen/db'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { ProductThumb } from '@/components/admin/ProductThumb'
import { StatusPill } from '@/components/admin/StatusPill'
import { SET_STATUS, parseSku } from '@/components/inventory/catalog-rules'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { RecipeEditor } from '@/components/inventory/RecipeEditor'
import { SetForm } from '@/components/inventory/SetForm'
import { SetPhotos } from '@/components/inventory/SetPhotos'
import { PageHeader } from '@/components/shell/PageHeader'
import { STOCK_ROLES, requireStaff } from '@/lib/auth'
import { getRecipe, getSet, listCollectionOptions, listMaterialOptions } from '../data'

type Props = { params: Promise<{ id: string }> }

export const metadata: Metadata = { title: 'Ubah set' }

export default async function EditSetPage({ params }: Props) {
  await requireStaff(STOCK_ROLES)
  const { id } = await params
  const [set, collections, materials, recipe] = await Promise.all([
    isUuid(id) ? getSet(id) : undefined,
    listCollectionOptions(),
    listMaterialOptions(),
    isUuid(id) ? getRecipe(id) : undefined,
  ])
  if (!set || !recipe) notFound()
  // The set stores neither its kode nor its cut: both live in its variants' SKUs (TN-{kode}-{cut}-{size}).
  const base = set.variants[0] && parseSku(set.variants[0].sku)
  const status = SET_STATUS[set.status]

  return (
    <>
      <PageHeader eyebrow="Gudang Bandung" title="Produk &" accent="stok" />
      <ProdukTabs current="set" />
      <Link href="/produk/set" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua set
      </Link>
      <div className="grid grid-cols-1 items-start gap-4 min-[1001px]:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <Panel
            title={set.name}
            subtitle={`N° ${set.number}`}
            action={
              <StatusPill tone={status.tone} size="sm">
                {status.label}
              </StatusPill>
            }
          >
            {base ? (
              <SetForm
                collections={collections}
                set={{
                  id: set.id,
                  code: base.code,
                  cut: base.cut,
                  values: {
                    name: set.name,
                    slug: set.slug,
                    number: set.number,
                    collectionId: set.collectionId ?? '',
                    pattern: set.pattern,
                    sizes: set.variants.map((v) => v.size),
                    priceIdr: String(set.priceIdr),
                    compareAtIdr: set.compareAtIdr === null ? '' : String(set.compareAtIdr),
                    weightGrams: String(set.weightGrams),
                    isNew: set.isNew,
                    isLimited: set.isLimited,
                    comfortCool: String(set.comfortCool),
                    comfortSoft: String(set.comfortSoft),
                    comfortDrape: String(set.comfortDrape),
                    description: set.description,
                    fabric: set.fabric,
                    status: set.status,
                  },
                }}
              />
            ) : (
              <p className="m-0 text-body-sm text-danger">SKU set ini tidak sesuai pola TN-KODE-POTONGAN-UKURAN, jadi formulir tidak bisa dibuka. Periksa SKU ukurannya di database.</p>
            )}
          </Panel>
          <Panel title="Foto" subtitle="Foto pertama jadi foto utama di kartu toko. Satu set maksimal 6 foto.">
            <SetPhotos productId={set.id} images={set.images} />
          </Panel>
          <Panel title="Bahan per ukuran" subtitle="Resep: berapa bahan yang dipakai satu set di tiap ukuran. Dipakai untuk perkiraan cukup berapa set dan kebutuhan produksi.">
            <RecipeEditor
              key={set.variants.map((v) => v.size).join()}
              productId={set.id}
              sizes={set.variants.map((v) => v.size)}
              materials={materials}
              initial={recipe}
            />
          </Panel>
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel title="Foto utama" subtitle={set.images.length ? `${set.images.length} foto` : 'Belum ada foto. Set tanpa foto belum bisa dijadikan aktif.'}>
            <ProductThumb image={set.images[0]} width={160} />
          </Panel>
          <Panel title="Ukuran sekarang" subtitle="Stok dicatat lewat Terima barang di halaman Stok.">
            <ul className="m-0 list-none p-0">
              {set.variants.map((v) => (
                <li key={v.id} className="flex flex-wrap items-baseline justify-between gap-x-3 border-t border-line py-2 first:border-t-0">
                  <span className="font-semibold">{v.size}</span>
                  <span className="text-body-sm text-ink-muted">{v.sku}</span>
                  <span className="text-body-sm">
                    stok {v.stock}
                    {v.reserved > 0 ? `, ditahan ${v.reserved}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </>
  )
}
