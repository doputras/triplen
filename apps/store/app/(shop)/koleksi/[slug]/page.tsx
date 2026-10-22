import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getCollectionBySlug, listLiveCollections } from '@triplen/db'
import { ProductGrid } from '@/components/catalog/ProductGrid'
import { toStoreCollection, toStoreProduct } from '@/components/catalog/types'
import { EditionBanner } from '@/components/home/EditionBanner'
import { EditionBook } from '@/components/home/EditionBook'

type Props = { params: Promise<{ slug: string }> }

// generateMetadata and the page both need the collection; one query per request.
const getCollection = cache(getCollectionBySlug)

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const found = await getCollection((await params).slug)
  if (!found) return {}
  const { name, blurb, headline, headlineAccent, image } = found.collection
  const description = blurb ?? [headline, headlineAccent].filter(Boolean).join(' ')
  return { title: name, description, openGraph: { title: name, description, images: [{ url: image, alt: '' }] } }
}

/** One edition: its banner, then its sets (a draft or unknown collection is a 404). */
export default async function CollectionPage({ params }: Props) {
  const found = await getCollection((await params).slug)
  if (!found) notFound()
  const { collection } = found
  const [live, products] = [await listLiveCollections(), found.products.map(toStoreProduct)]

  return (
    <main className="pt-10 pb-20 md:pt-16 md:pb-[clamp(72px,9vw,120px)]">
      <div className="px-4 text-center">
        <p className="eyebrow m-0 mb-3 text-ink-muted">Koleksi · Edisi N° {collection.number}</p>
        <h1 className="serif m-0 text-heading-1 font-[380]">{collection.name}</h1>
      </div>

      {/* All live editions, so the banner badges the newest one correctly; this page only shows its own sets. */}
      <EditionBook collections={live.map(toStoreCollection)} products={products} initialId={collection.id}>
        <EditionBanner standalone className="mt-8 md:mt-10" />
      </EditionBook>

      <div className="mx-auto mt-12 max-w-[1280px] px-4 md:mt-16 md:px-[clamp(16px,4vw,40px)]">
        <ProductGrid products={products} eager />
      </div>
    </main>
  )
}
