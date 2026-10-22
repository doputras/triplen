import type { Metadata } from 'next'
import { listLiveCollections, listProducts } from '@triplen/db'
import { SplitHeadline } from '@triplen/ui'
import { ProductGrid } from '@/components/catalog/ProductGrid'
import { MOTIFS, SORTS, oneOf, toStoreCollection, toStoreProduct } from '@/components/catalog/types'

export const metadata: Metadata = {
  title: 'Koleksi',
  description: 'Semua set piyama TripleN: gingham, polkadot, garis, satin, dan dress. Setiap set dijual lengkap.',
}

export default async function CollectionPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [products, collections, params] = await Promise.all([listProducts(), listLiveCollections(), searchParams])

  return (
    <main className="mx-auto max-w-[1280px] px-4 pt-10 pb-20 md:px-[clamp(16px,4vw,40px)] md:pt-16 md:pb-[clamp(72px,9vw,120px)]">
      <ProductGrid
        products={products.map(toStoreProduct)}
        collections={collections.map(toStoreCollection)}
        eager
        initialMotif={oneOf(MOTIFS.map((m) => m.key), params.motif, 'all')}
        initialSort={oneOf(SORTS.map((s) => s.key), params.urut, 'terbaru')}
      >
        <div className="text-center">
          <p className="eyebrow m-0 mb-3 text-ink-muted">Koleksi</p>
          <SplitHeadline as="h1" bold="The" italic="collection." size="md" className="justify-center gap-x-2.5" />
        </div>
      </ProductGrid>
    </main>
  )
}
