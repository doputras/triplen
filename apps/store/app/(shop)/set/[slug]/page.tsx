import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { getProductBySlug, listProducts } from '@triplen/db'
import { Badge, CareLabel, Icon, PriceTag, ProductCard, RicRacDivider, SizeChart, SplitHeadline, formatIDR, type IconName } from '@triplen/ui'
import { Accordion } from '@/components/product/Accordion'
import { Gallery } from '@/components/product/Gallery'
import { PatternChips } from '@/components/product/PatternChips'
import { AddButton, Purchase, SizeSelect } from '@/components/product/Purchase'
import { RecentlyViewed } from '@/components/product/RecentlyViewed'
import { productBadges } from '@/components/product/badges'

type Props = { params: Promise<{ slug: string }> }

// generateMetadata and the page both need the set; one query per request.
const getProduct = cache(getProductBySlug)

const GUTTER = 'px-[clamp(16px,4vw,32px)]'

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug)
  if (!product) return {}
  const photo = product.images[0]
  return {
    title: product.name,
    description: product.description,
    openGraph: {
      title: product.name,
      description: product.description,
      images: photo ? [{ url: photo, alt: product.name }] : undefined,
    },
  }
}

const SERVICE: { icon: IconName; lead: string; text: string }[] = [
  { icon: 'truck', lead: 'Dikirim hari ini', text: 'untuk pesanan sebelum 15.00. GoSend tersedia di Bandung.' },
  { icon: 'return', lead: 'Tukar ukuran gratis', text: 'dalam 14 hari selama label masih terpasang.' },
  { icon: 'check', lead: 'Bayar dengan tenang', text: 'lewat QRIS, Virtual Account, e-wallet, kartu, atau PayLater.' },
]

export default async function ProductPage({ params }: Props) {
  const { slug } = await params
  const product = await getProduct(slug)
  if (!product) notFound()
  const all = await listProducts()

  const photo = product.images[0]
  const at = all.findIndex((p) => p.slug === slug)
  const more = [...all.slice(at + 1), ...all.slice(0, Math.max(at, 0))].slice(0, 4)

  return (
    <Purchase
      slug={product.slug}
      name={product.name}
      priceIdr={product.priceIdr}
      variants={product.variants.map((v) => ({ id: v.id, size: v.size, available: v.available }))}
      whatsapp={process.env.NEXT_PUBLIC_WHATSAPP ?? ''}
    >
      <RecentlyViewed slug={product.slug} />
      <div className={`mx-auto w-full max-w-page ${GUTTER}`}>
        <nav aria-label="Breadcrumb" className="flex flex-wrap gap-2 py-4 text-body-sm text-ink-muted">
          <Link href="/" className="text-ink-muted">
            Beranda
          </Link>
          <span aria-hidden="true">/</span>
          <Link href="/koleksi" className="text-ink-muted">
            Koleksi
          </Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page" className="text-ink">
            {product.name}
          </span>
        </nav>

        <div className="grid items-start gap-x-[clamp(28px,4vw,56px)] gap-y-8 lg:grid-cols-[minmax(0,1fr)_minmax(380px,460px)]">
          <div className="min-w-0 lg:col-start-1 lg:row-start-1">
            {photo ? <Gallery src={photo} name={product.name} slug={product.slug} /> : <div className="aspect-[4/5] rounded-md bg-oat" />}
          </div>

          <div className="flex min-w-0 flex-col gap-[22px] lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-3">
                <p className="eyebrow m-0 text-ink-muted">{product.cutLine}</p>
                <div className="flex gap-1.5">
                  {productBadges(product).map((b) => (
                    <Badge key={b.label} tone={b.tone}>
                      {b.label}
                    </Badge>
                  ))}
                </div>
              </div>
              <h1 className="serif m-0 text-[clamp(30px,3vw,40px)] leading-[1.12] font-normal tracking-[-0.01em] text-ink">{product.name}</h1>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <PriceTag price={product.priceIdr} compareAt={product.compareAtIdr ?? undefined} size="lg" />
                <span className="text-body-sm text-ink-muted">atau 3× {formatIDR(Math.ceil(product.priceIdr / 3))} dengan PayLater</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <p className="m-0 text-body-lg">{product.description}</p>
              <p className="m-0 text-body-sm text-ink-muted">Dalam satu set: {product.inside}</p>
            </div>

            <div>
              <p className="m-0 mb-2.5 text-label font-semibold text-ink">
                Motif: <span className="font-normal">{product.name}</span>
              </p>
              <PatternChips sets={all} currentSlug={product.slug} />
            </div>

            <SizeSelect />

            <div className="hidden lg:block">
              <AddButton />
            </div>

            <ul className="m-0 flex list-none flex-col border-t border-line p-0 text-label">
              {SERVICE.map((s) => (
                <li key={s.icon} className="flex gap-3.5 border-b border-line py-3.5">
                  <Icon name={s.icon} size={20} className="mt-0.5" />
                  <p className="m-0">
                    <strong className="font-semibold">{s.lead}</strong> {s.text}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <section aria-label="Detail produk" className="min-w-0 lg:col-start-1 lg:row-start-2">
            <SplitHeadline as="h2" bold="The" italic="details." size="sm" className="mb-4" />
            <div className="border-b border-line">
              <Accordion id="ukuran" title="Tabel ukuran" open>
                <div className="flex flex-col gap-4">
                  <SizeChart garment="short-sleeve" />
                  {product.cutLine.includes('Long Legs') && <SizeChart garment="long-pants" />}
                </div>
              </Accordion>
              <Accordion title="Bahan & detail">
                <p className="m-0">{product.fabric}</p>
              </Accordion>
              <Accordion title="Perawatan">
                <div className="flex flex-col gap-4">
                  <CareLabel />
                  <p className="m-0 text-ink-muted">Cuci 30°C, tanpa pemutih, setrika suhu rendah, jemur di tempat teduh.</p>
                </div>
              </Accordion>
              <Accordion title="Pengiriman & penukaran">
                <p className="m-0">
                  Dikirim dari Bandung lewat JNE, SiCepat, atau GoSend untuk area Bandung. Tukar ukuran gratis dalam 14 hari selama label masih terpasang.
                </p>
              </Accordion>
            </div>
          </section>
        </div>
      </div>

      {more.length > 0 && (
        <section aria-label="Set lainnya" className={`mx-auto w-full max-w-page ${GUTTER} py-[clamp(48px,6vw,80px)]`}>
          <RicRacDivider tone="gold" className="mb-10" />
          <SplitHeadline as="h2" bold="Set" italic="lainnya." size="sm" className="mb-6" />
          <div className="grid grid-cols-2 gap-x-3 gap-y-7 lg:grid-cols-4 lg:gap-x-5">
            {more.map((p) => {
              const badge = productBadges(p)[0]
              return (
                <ProductCard
                  key={p.slug}
                  href={`/set/${p.slug}`}
                  image={p.images[0]}
                  imagePosition="50% 10%"
                  imageAlt={p.name}
                  cut={p.cutLine}
                  name={p.name}
                  price={p.priceIdr}
                  compareAt={p.compareAtIdr ?? undefined}
                  badge={badge?.label}
                  badgeTone={badge?.tone}
                  soldOut={p.soldOut}
                />
              )
            })}
          </div>
        </section>
      )}
    </Purchase>
  )
}
