import Image from 'next/image'
import Link from 'next/link'
import { Icon } from '@triplen/ui'
import type { StoreCollection } from './types'

/**
 * A collection's separator in the grid: its mood photo on plum-deep, eyebrow, headline with an italic accent and a link
 * to the collection page. Always starts a new row and spans two columns; the collection's sets follow it.
 */
export function CollectionCard({ collection: c }: { collection: StoreCollection }) {
  return (
    <Link
      href={`/koleksi/${c.slug}`}
      className="relative col-span-2 col-start-1 flex h-[260px] items-end overflow-hidden rounded-md bg-plum-deep text-on-plum-deep no-underline md:h-auto md:min-h-full"
    >
      <Image src={c.image} alt="" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover opacity-55" />
      <span className="relative box-border flex w-full flex-col gap-1.5 bg-linear-to-b from-plum-deep/0 from-0% via-plum-deep/90 via-45% to-plum-deep/90 px-[18px] pt-20 pb-[18px] md:gap-2.5 md:px-[clamp(20px,3vw,36px)] md:pt-[120px] md:pb-[clamp(20px,3vw,36px)]">
        <span className="eyebrow text-on-plum-deep/85">{c.eyebrow}</span>
        <span className="serif text-[26px] leading-[30px] font-[360] md:text-[clamp(28px,3vw,40px)] md:leading-[1.08]">
          {c.headline}
          {c.headlineAccent && (
            <>
              {' '}
              <em className="italic">{c.headlineAccent}</em>
            </>
          )}
        </span>
        <span className="inline-flex items-center gap-2 text-body-sm font-semibold md:text-label">
          {c.ctaLabel}
          <span className="sr-only">: {c.name}</span>
          <Icon name="chevron-right" size={16} />
        </span>
      </span>
    </Link>
  )
}
