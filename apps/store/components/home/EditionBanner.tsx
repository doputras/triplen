'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Badge, Button, Icon } from '@triplen/ui'
import { useEditionBook } from './EditionBook'

const FRAME =
  'shadow-[inset_0_0_0_6px_var(--color-linen-raised),inset_0_0_0_7px_var(--color-line),0_20px_40px_-24px_rgb(0_0_0/0.3)] lg:shadow-[inset_0_0_0_7px_var(--color-linen-raised),inset_0_0_0_8px_var(--color-line),0_24px_48px_-30px_rgb(0_0_0/0.3)]'

const ROUND = 'grid size-11 place-items-center rounded-full border border-line-strong bg-linen-raised text-ink transition-colors duration-200 ease-calm hover:border-ink'

/**
 * The open edition, in the panel under the hero: photos of its first sets, the "Edisi baru" badge on the newest,
 * headline, blurb and the way into the collection. Arrows and dots move through the editions with the coupon fan.
 * `standalone` is the collection's own page: no arrows, and no link back to itself.
 */
export function EditionBanner({ standalone = false, className = '' }: { standalone?: boolean; className?: string }) {
  const { collections, selected: c, select, setsOf } = useEditionBook()
  const at = collections.findIndex((x) => x.id === c.id)
  const photos = setsOf(c.id).slice(0, 4)
  const step = (by: 1 | -1) => select(collections[(at + by + collections.length) % collections.length].id)

  return (
    <section aria-label="Edisi" className={`relative z-20 mx-auto max-w-[1180px] px-3.5 md:px-[clamp(16px,4vw,32px)] ${className}`}>
      <div
        className={`grid gap-[18px] rounded-md bg-linen-raised p-[18px] lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-center lg:gap-[clamp(24px,4vw,56px)] lg:p-[clamp(20px,3.4vw,44px)] ${FRAME}`}
      >
        {/* Keyed on the edition so a new one fades in (where @starting-style is supported). */}
        <div key={c.id} className="flex h-[220px] gap-2 transition-opacity duration-300 ease-calm starting:opacity-0 md:h-[320px] lg:h-[420px] lg:gap-3">
          {photos.map((p, i) => (
            <Link key={p.slug} href={`/set/${p.slug}`} className={`relative min-w-0 flex-1 overflow-hidden rounded-[6px] bg-oat ${i >= 2 ? 'max-md:hidden' : ''}`}>
              <Image src={p.image} alt={p.name} fill sizes="(min-width: 1024px) 16vw, 50vw" className="object-cover" />
            </Link>
          ))}
        </div>

        <div aria-live="polite">
          <div key={c.id} className="flex flex-col items-start gap-3 transition-opacity duration-300 ease-calm starting:opacity-0 lg:gap-4">
            <Badge tone={at === 0 ? 'new' : 'neutral'}>{at === 0 ? 'Edisi baru' : `Edisi N° ${c.number}`}</Badge>
            <div>
              <p className="eyebrow m-0 text-ink-muted">{c.eyebrow}</p>
              <h2 className="serif m-0 mt-1.5 text-[28px] leading-[32px] font-[380] lg:text-[clamp(32px,3.2vw,46px)] lg:leading-[1.05]">
                {c.headline}
                {c.headlineAccent && (
                  <>
                    {' '}
                    <em className="text-plum italic">{c.headlineAccent}</em>
                  </>
                )}
              </h2>
            </div>
            {c.blurb && <p className="m-0 text-[14px] leading-[22px] text-ink-muted lg:text-body-lg">{c.blurb}</p>}
            {!standalone && (
              <Button href={`/koleksi/${c.slug}`} size="lg" iconAfter="chevron-right" className="mt-1">
                {c.ctaLabel}
                <span className="sr-only">: {c.name}</span>
              </Button>
            )}
          </div>
        </div>

        {!standalone && collections.length > 1 && (
          <div className="flex items-center justify-center gap-1 lg:col-span-2">
            <button type="button" aria-label="Edisi sebelumnya" onClick={() => step(-1)} className={ROUND}>
              <Icon name="chevron-right" size={18} className="rotate-180" />
            </button>
            <div className="flex items-center">
              {collections.map((x, i) => (
                <button key={x.id} type="button" aria-label={`Buka ${x.name}`} aria-pressed={i === at} onClick={() => select(x.id)} className="grid size-11 place-items-center">
                  <span aria-hidden="true" className={`block h-2 rounded-full transition-[width,background-color] duration-200 ease-calm ${i === at ? 'w-6 bg-plum' : 'w-2 bg-line-strong'}`} />
                </button>
              ))}
            </div>
            <button type="button" aria-label="Edisi berikutnya" onClick={() => step(1)} className={ROUND}>
              <Icon name="chevron-right" size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
