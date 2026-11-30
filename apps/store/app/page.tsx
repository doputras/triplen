import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { listLiveCollections, listProducts } from '@triplen/db'
import { AnnouncementBar, RicRacDivider, SplitHeadline } from '@triplen/ui'
import { ProductGrid } from '@/components/catalog/ProductGrid'
import { toStoreCollection, toStoreProduct } from '@/components/catalog/types'
import { EditionBanner } from '@/components/home/EditionBanner'
import { EditionBook } from '@/components/home/EditionBook'
import { EditionSets } from '@/components/home/EditionSets'
import { FanCards } from '@/components/home/FanCards'
import { HeroVideo } from '@/components/home/HeroVideo'
import { TrustRow } from '@/components/home/TrustRow'
import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'
import { THEME_COOKIE, parseTheme } from '@/lib/theme'

export const metadata: Metadata = {
  openGraph: {
    title: 'TripleN · Piyama katun, dijahit di Bandung',
    description: 'Set piyama dan loungewear TripleN. Dijahit di Bandung dalam jumlah kecil, dijual sebagai satu set lengkap.',
    locale: 'id_ID',
    type: 'website',
    images: [{ url: '/products/plum-satin-set.jpg', width: 899, height: 1599, alt: 'Plum Satin Set' }],
  },
}

export default async function Home() {
  const [catalog, live, jar] = await Promise.all([listProducts(), listLiveCollections(), cookies()])
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value)
  const products = catalog.map(toStoreProduct)
  const collections = live.map(toStoreCollection)

  // A dark ground in both themes: focus rings here are cream (the menu dialog keeps the normal ring).
  const hero = (
    <section aria-label="Pembuka" className="relative overflow-hidden bg-plum-deep text-on-plum-deep [&_:focus-visible:not(dialog_*)]:outline-on-plum-deep">
      <HeroVideo />
      <div className="relative z-10">
        <SiteHeader variant="overlay" />
        <div className="mx-auto max-w-[1240px] px-[22px] pt-[30px] text-center md:px-[clamp(16px,4vw,32px)] md:pt-[clamp(32px,5vw,64px)]">
          <div className="eyebrow text-on-plum-deep/85">
            <span className="md:hidden">Buku set · musim hujan</span>
            <span className="hidden md:inline">Buku set TripleN · edisi musim hujan</span>
          </div>
          <h1 className="serif m-0 mt-3 text-[42px] leading-[44px] font-[330] tracking-[-0.025em] md:mt-4 md:text-[clamp(44px,6vw,86px)] md:leading-none md:tracking-[-0.03em]">
            Satu set, satu malam<br className="max-md:hidden" /> yang{' '}
            {/* ponytail: the hero's soft-pink accent has no Day token (it is Night's plum); hex lives only here, on the photo ground. */}
            <em className="text-[#dcaac7] italic">tenang.</em>
          </h1>
          <p className="mx-auto mt-3.5 max-w-[34em] text-[15px] leading-6 md:mt-[18px] md:text-body-lg">
            <span className="md:hidden">Geser bukunya, ambil satu halaman.</span>
            <span className="hidden md:inline">
              Buka bukunya, ambil satu halaman. Setiap set dijahit di Bandung dalam jumlah kecil, dengan piping yang dipasang satu per satu.
            </span>
          </p>
        </div>
        {collections.length > 0 ? <FanCards /> : <div className="pb-20 md:pb-28" />}
      </div>
    </section>
  )

  return (
    <>
      <AnnouncementBar icon={false}>
        <span className="md:hidden">Dikirim hari ini dari Bandung · Tukar ukuran gratis 14 hari</span>
        <span className="hidden md:inline">Dikirim hari ini dari Bandung untuk pesanan sebelum 15.00 · Tukar ukuran gratis 14 hari</span>
      </AnnouncementBar>

      <main>
        {collections.length > 0 ? (
          <EditionBook collections={collections.slice(0, 7)} products={products}>
            {hero}
            <EditionBanner className="-mt-[104px] lg:-mt-[130px]" />
            <EditionSets />
          </EditionBook>
        ) : (
          hero
        )}

        <section id="katalog" aria-label="Koleksi" className="mx-auto max-w-[1280px] px-4 pt-16 md:px-[clamp(16px,4vw,40px)] md:pt-[clamp(80px,10vw,136px)]">
          <ProductGrid products={products} collections={collections}>
            <div className="flex flex-col items-center gap-3">
              <div className="w-[110px] md:w-[140px]">
                <RicRacDivider tone="gold" />
              </div>
              <SplitHeadline as="h2" bold="The" italic="collection." size="md" className="justify-center gap-x-2 [&_em]:text-plum" />
            </div>
          </ProductGrid>
        </section>

        <TrustRow theme={theme} />
      </main>

      <SiteFooter />
    </>
  )
}
