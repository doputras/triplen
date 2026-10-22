'use client'

import { Fragment, useState, type ReactNode } from 'react'
import { SWATCHES } from '@triplen/ui'
import { CatalogCard } from './CatalogCard'
import { EditorialTile } from './EditorialTile'
import { arrowKeys } from './radio'
import { MOTIFS, SORTS, type MotifKey, type SortKey, type StoreProduct } from './types'

const NO_SCROLLBAR = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

/**
 * Heading (children), count line, motif filter, sort and the product grid.
 * `products` arrive in "Terbaru" order (sortOrder); filter and sort live in local state.
 */
export function ProductGrid({
  products,
  editorial = false,
  eager = false,
  initialMotif = 'all',
  initialSort = 'terbaru',
  children,
}: {
  products: StoreProduct[]
  /** Slot the Plum Satin editorial tile into the unfiltered grid. */
  editorial?: boolean
  /** The grid starts above the fold (the collection page): load the first row's photos eagerly. */
  eager?: boolean
  initialMotif?: MotifKey
  initialSort?: SortKey
  children?: ReactNode
}) {
  const [motif, setMotif] = useState<MotifKey>(initialMotif)
  const [sort, setSort] = useState<SortKey>(initialSort)

  const list = (motif === 'all' ? [...products] : products.filter((p) => p.pattern === motif)).sort((a, b) =>
    sort === 'termurah' ? a.priceIdr - b.priceIdr : sort === 'termahal' ? b.priceIdr - a.priceIdr : 0,
  )
  const showTile = editorial && motif === 'all' && list.length > 3

  return (
    <div>
      {children}
      <p className="m-0 mt-2.5 text-center text-body-sm text-ink-muted tabular-nums md:text-label" aria-live="polite">
        {list.length} set · semua dijual sebagai satu set lengkap
      </p>

      <div className="mt-[18px] flex flex-col gap-2.5 md:mt-8 md:mb-9 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-3.5 md:border-y md:border-line md:py-3.5">
        <div role="group" aria-label="Saring motif" className={`-m-1 flex gap-1.5 overflow-x-auto p-1 md:flex-wrap md:overflow-visible ${NO_SCROLLBAR}`}>
          {MOTIFS.map((m) => {
            const on = motif === m.key
            return (
              <button
                key={m.key}
                type="button"
                aria-pressed={on}
                onClick={() => setMotif(m.key)}
                className={`flex min-h-11 shrink-0 items-center gap-2 rounded-full py-0 pr-3 pl-[5px] text-body-sm font-semibold transition-colors duration-200 ease-calm md:pr-3.5 md:pl-1.5 ${
                  on ? 'bg-plum text-on-plum' : 'bg-transparent text-ink inset-ring-[1.5px] inset-ring-line hover:inset-ring-line-strong'
                }`}
              >
                <span aria-hidden="true" className="size-7 rounded-full inset-ring-1 inset-ring-ink/15" style={SWATCHES[m.swatch]} />
                {m.label}
              </button>
            )
          })}
        </div>

        <div className="flex items-center justify-between md:block">
          <span className="text-body-sm text-ink-muted md:hidden">Urutkan</span>
          <div role="radiogroup" aria-label="Urutkan" className="flex gap-0.5 rounded-sm bg-oat p-[3px]">
            {SORTS.map((s) => {
              const on = sort === s.key
              return (
                <button
                  key={s.key}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  aria-label={s.aria}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setSort(s.key)}
                  onKeyDown={arrowKeys}
                  className={`h-[38px] rounded-sm px-2.5 text-caption font-semibold transition-colors duration-200 ease-calm md:px-3 md:text-body-sm ${
                    on ? 'bg-linen-raised text-ink shadow-[0_1px_2px_#2a20301a]' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {s.label}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {list.length === 0 ? (
        <p className="mt-8 text-center text-ink-muted">Belum ada set dengan motif ini.</p>
      ) : (
        <div className="mt-[22px] grid grid-flow-dense grid-cols-2 gap-x-3 gap-y-[26px] md:mt-0 md:grid-cols-3 md:gap-x-[22px] md:gap-y-9 lg:grid-cols-4">
          {list.map((p, i) => (
            <Fragment key={p.slug}>
              {showTile && i === 3 && <EditorialTile />}
              <CatalogCard product={p} eager={eager && i < 4} />
            </Fragment>
          ))}
        </div>
      )}
    </div>
  )
}
