import { FilterTabs } from '@/components/admin/FilterTabs'

const TABS = [
  { key: 'stok', label: 'Stok', href: '/produk' },
  { key: 'set', label: 'Set', href: '/produk/set' },
  { key: 'koleksi', label: 'Koleksi', href: '/produk/koleksi' },
  { key: 'bahan', label: 'Bahan', href: '/produk/bahan' },
  { key: 'produksi', label: 'Produksi', href: '/produk/produksi' },
  { key: 'mitra', label: 'Mitra', href: '/produk/mitra' },
] as const

export type ProdukTab = (typeof TABS)[number]['key']

/** The tabs under the "Produk & stok" header. Every /produk/* page renders it and says which tab it belongs to. */
export function ProdukTabs({ current }: { current: ProdukTab }) {
  return <FilterTabs label="Bagian produk & stok" tabs={TABS.map((t) => ({ label: t.label, href: t.href, active: t.key === current }))} />
}
