'use client'

import Link from 'next/link'
import { Icon } from '@triplen/ui'
import { CatalogCard } from '../catalog/CatalogCard'
import { useEditionBook } from './EditionBook'

/** The open edition's sets in a scrolling row, with quick add, under the edition banner. */
export function EditionSets() {
  const { selected: c, setsOf } = useEditionBook()
  const sets = setsOf(c.id)

  return (
    <section aria-labelledby="edition-sets" className="mx-auto max-w-[1280px] px-4 pt-11 md:px-[clamp(16px,4vw,40px)] md:pt-16">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-1 md:mb-5">
        <div>
          <h2 id="edition-sets" className="serif m-0 text-heading-2 font-[420]">
            {c.name}
          </h2>
          <p className="m-0 text-body-sm text-ink-muted tabular-nums">{sets.length} set · dijual sebagai satu set lengkap</p>
        </div>
        <Link href={`/koleksi/${c.slug}`} className="inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold">
          Lihat semua<span className="sr-only"> {c.name}</span>
          <Icon name="chevron-right" size={16} />
        </Link>
      </div>
      {/* Keyed on the edition so a switch fades the new sets in. The padding keeps focus rings inside the scroller. */}
      <ul
        key={c.id}
        className="-m-1 flex list-none snap-x snap-mandatory gap-3 overflow-x-auto p-1 transition-opacity duration-300 ease-calm [scrollbar-width:none] starting:opacity-0 md:gap-[22px] [&::-webkit-scrollbar]:hidden"
      >
        {sets.map((p) => (
          <li key={p.slug} className="w-[44%] shrink-0 snap-start md:w-[calc((100%-44px)/3)] lg:w-[calc((100%-66px)/4)]">
            <CatalogCard product={p} />
          </li>
        ))}
      </ul>
    </section>
  )
}
