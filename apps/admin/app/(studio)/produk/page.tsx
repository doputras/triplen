import type { Metadata } from 'next'
import { Button } from '@triplen/ui'
import { EmptyState } from '@/components/admin/EmptyState'
import { FilterTabs } from '@/components/admin/FilterTabs'
import { KpiCard, KpiGrid } from '@/components/admin/KpiCard'
import { Panel } from '@/components/admin/Panel'
import { SampleDataLabel } from '@/components/admin/SampleDataLabel'
import { formatIDRShort, formatNumber } from '@/components/admin/format'
import { coverDays, restockPlan, restockTip } from '@/components/inventory/insights'
import { ProductDetail } from '@/components/inventory/ProductDetail'
import { ProductionPanel, RawMaterialsPanel } from '@/components/inventory/ProductionPanels'
import { ProdukTabs } from '@/components/inventory/ProdukTabs'
import { StockMatrix } from '@/components/inventory/StockMatrix'
import { RESTOCK_BELOW } from '@/components/inventory/stock'
import { PageHeader } from '@/components/shell/PageHeader'
import { FINANCE_ROLES, STOCK_ROLES, hasRole, requireStaff } from '@/lib/auth'
import { getInventory, getMovements, getProductionOverview, type InventoryProduct } from './data'
import { CHANNEL_SYNC, SAMPLE_COVER_DAYS, SAMPLE_TIPS } from './sample-data'

export const metadata: Metadata = { title: 'Produk & stok' }

type Filter = 'all' | 'low' | 'out'
const isLow = (p: InventoryProduct) => p.variants.some((v) => v.available < RESTOCK_BELOW)
const isOut = (p: InventoryProduct) => p.variants.some((v) => v.available === 0)

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ filter?: string; p?: string; aksi?: string }> }) {
  const staff = await requireStaff()
  const sp = await searchParams
  const [{ products, hasSales }, production] = await Promise.all([getInventory(), getProductionOverview()])

  const filter: Filter = sp.filter === 'low' || sp.filter === 'out' ? sp.filter : 'all'
  const visible = products.filter(filter === 'low' ? isLow : filter === 'out' ? isOut : () => true)
  const selected = visible.find((p) => p.slug === sp.p) ?? visible[0]
  const movements = selected ? await getMovements(selected.id) : []
  const canAdjust = hasRole(staff.role, STOCK_ROLES)
  const showMoney = hasRole(staff.role, FINANCE_ROLES) // cost prices are for the finance roles

  // Days of cover and the restock tip: the last 30 days of sales once there are any, the design's sample numbers until then.
  const cover = Object.fromEntries(products.map((p) => [p.slug, hasSales ? coverDays(p.available, p.sold30) : (SAMPLE_COVER_DAYS[p.slug] ?? null)]))
  const plan = selected && hasSales ? restockPlan(selected.variants) : []
  const sampleTip = selected && !hasSales ? SAMPLE_TIPS[selected.slug] : undefined
  const tip = plan.length ? { text: restockTip(plan), sample: false } : sampleTip ? { text: sampleTip, sample: true } : null

  const variants = products.flatMap((p) => p.variants)
  const outSkus = variants.filter((v) => v.available === 0).length
  const lowSkus = variants.filter((v) => v.available > 0 && v.available < RESTOCK_BELOW).length
  const inventoryValue = variants.reduce((n, v) => n + v.stock * v.unitCostIdr, 0)

  const query = (f: Filter, slug?: string) => {
    const p = new URLSearchParams()
    if (f !== 'all') p.set('filter', f)
    if (slug) p.set('p', slug)
    const s = p.toString()
    return `/produk${s ? `?${s}` : ''}`
  }
  const base = query(filter, selected?.slug)
  const withAction = (aksi: string) => `${base}${base.includes('?') ? '&' : '?'}aksi=${aksi}#sesuaikan`

  return (
    <>
      <PageHeader
        eyebrow="Gudang Bandung"
        title="Produk &"
        accent="stok"
        actions={
          canAdjust && selected ? (
            <>
              <Button href={withAction('adjustment')} variant="secondary" size="sm">
                Stok opname
              </Button>
              <Button href={withAction('restock')} variant="secondary" size="sm">
                Terima barang
              </Button>
            </>
          ) : undefined
        }
      />
      <ProdukTabs current="stok" />

      <KpiGrid cols={showMoney ? 5 : 4} label="Ringkasan stok">
        {showMoney && <KpiCard label="Nilai persediaan" value={formatIDRShort(inventoryValue)} sub="harga pokok, rata-rata" />}
        <KpiCard label="Unit siap jual" value={formatNumber(products.reduce((n, p) => n + p.available, 0))} sub={`${variants.length} SKU aktif`} />
        <KpiCard label="Perlu restock" value={`${outSkus + lowSkus} SKU`} tone={outSkus + lowSkus > 0 ? 'danger' : 'default'} sub={`${outSkus} habis · ${lowSkus} di bawah batas`} />
        <KpiCard label="Dipesan, belum dibayar" value={`${formatNumber(products.reduce((n, p) => n + p.reserved, 0))} unit`} sub="ditahan sampai waktu bayar habis" />
        <KpiCard label="Sedang dijahit" value={`${formatNumber(production.sewingUnits)} unit`} sub={`${production.open.length} PO ke penjahit`} />
      </KpiGrid>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <FilterTabs
          label="Saring stok"
          tabs={[
            { label: 'Semua', count: products.length, href: query('all', selected?.slug), active: filter === 'all' },
            { label: 'Stok menipis', count: products.filter(isLow).length, href: query('low'), active: filter === 'low' },
            { label: 'Habis', count: products.filter(isOut).length, href: query('out'), active: filter === 'out' },
          ]}
        />
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2 text-caption text-ink-muted">
          <span className="font-semibold text-ink">Stok tersinkron ke</span>
          {CHANNEL_SYNC.channels.map((c) => (
            <span key={c} className="flex items-center gap-1.5">
              <span aria-hidden="true" className="size-2 rounded-full bg-success" />
              {c}
            </span>
          ))}
          <span>{CHANNEL_SYNC.when}</span>
          <SampleDataLabel />
        </div>
      </div>

      {selected ? (
        <div className="flex flex-wrap items-start gap-4">
          <StockMatrix products={visible} selectedSlug={selected.slug} hrefFor={(slug) => query(filter, slug)} cover={cover} coverIsSample={!hasSales} />
          <ProductDetail
            product={selected}
            movements={movements}
            tip={tip}
            canAdjust={canAdjust}
            showMoney={showMoney}
            adjustReason={sp.aksi === 'adjustment' ? 'adjustment' : 'restock'}
            hrefForRestock={withAction('restock')}
          />
        </div>
      ) : (
        <Panel title="Matriks stok" titleHidden>
          <EmptyState icon="products" title={filter === 'out' ? 'Tidak ada produk yang habis' : products.length ? 'Tidak ada produk yang menipis' : 'Belum ada produk'}>
            {products.length ? 'Semua ukuran masih di atas batas restock.' : 'Produk aktif dari katalog muncul di sini dengan stok per ukuran.'}
          </EmptyState>
        </Panel>
      )}

      <div className="grid grid-cols-1 gap-4 min-[1001px]:grid-cols-2">
        <ProductionPanel orders={production.open} />
        <RawMaterialsPanel materials={production.materials} setFabricM={production.setFabricM} />
      </div>
    </>
  )
}
