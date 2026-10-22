'use client'

import Image from 'next/image'
import { useEffect, useRef, type CSSProperties } from 'react'
import { SWATCHES, formatIDR } from '@triplen/ui'
import { arrowKeys } from '../catalog/radio'
import { useSetBook } from './SetBook'

// Fan angles for seven cards: small on phones, wider from md. The middle card sits flat.
const TILT_SM = [-5, -3, -1.5, 0, 1.5, 3, 5]
const TILT_MD = [-10, -6.5, -3, 0, 3, 6.5, 10]

const POSE = [
  // Resting: rotated about its bottom edge, dropped a little. Selected: lifted and flat. Hover (unselected): lifted.
  '[transform:rotate(var(--r))_translateY(6px)] md:[transform:rotate(var(--rd))_translateY(var(--yd))]',
  'aria-checked:[transform:translateY(-22px)] md:aria-checked:[transform:translateY(-36px)]',
  'hover:aria-[checked=false]:[transform:translateY(-12px)]',
  '[filter:drop-shadow(0_12px_12px_rgb(0_0_0/0.4))] md:[filter:drop-shadow(0_14px_16px_rgb(0_0_0/0.4))]',
  'aria-checked:[filter:drop-shadow(0_22px_20px_rgb(0_0_0/0.5))] md:aria-checked:[filter:drop-shadow(0_28px_26px_rgb(0_0_0/0.5))]',
].join(' ')

// The scalloped hem: a row of semicircles cut out of the bottom edge.
const HEM =
  '[mask:radial-gradient(5px_at_50%_100%,#0000_96%,#000)_50%/12px_100%] md:[mask:radial-gradient(6px_at_50%_100%,#0000_96%,#000)_50%/14px_100%]'

/** The "Buku set": product cards fanned like an open book. Pick one and the spotlight below opens that set. */
export function FanCards() {
  const { products, selected, select } = useSetBook()
  const track = useRef<HTMLDivElement>(null)

  // On phones the fan scrolls: open it with the selected card centred instead of off to the right.
  useEffect(() => {
    const el = track.current
    const card = el?.querySelector<HTMLElement>('[aria-checked="true"]')
    if (el && card) el.scrollLeft = card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2
  }, [])

  return (
    <div
      ref={track}
      role="radiogroup"
      aria-label="Set pilihan"
      className="flex snap-x snap-mandatory overflow-x-auto pt-10 pb-[132px] pl-[104px] [scrollbar-width:none] md:snap-none md:justify-center-safe md:pt-16 md:pr-10 md:pb-[170px] md:pl-[110px] [&::-webkit-scrollbar]:hidden"
    >
      {products.map((p, i) => {
        const on = p.slug === selected.slug
        return (
          <button
            key={p.slug}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${p.name}, ${formatIDR(p.priceIdr)}`}
            tabIndex={on ? 0 : -1}
            onClick={() => select(p.slug)}
            onKeyDown={arrowKeys}
            className={`relative -mr-[38px] h-[312px] w-[182px] shrink-0 snap-center p-0 text-center transition-[transform,filter] duration-[360ms] ease-calm md:mr-0 md:-ml-[68px] md:h-[360px] md:w-[214px] ${POSE}`}
            style={
              {
                '--r': `${TILT_SM[i] ?? 0}deg`,
                '--rd': `${TILT_MD[i] ?? 0}deg`,
                '--yd': `${Math.abs(TILT_MD[i] ?? 0) * 1.4}px`,
                zIndex: on ? 20 : 10 - Math.abs(3 - i),
              } as CSSProperties
            }
          >
            <span
              className={`absolute inset-0 box-border flex flex-col items-center rounded-t-[3px] bg-linen-raised px-[15px] pt-[15px] pb-[26px] md:px-[18px] md:pt-[18px] md:pb-[30px] ${HEM}`}
            >
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-[7px] top-[7px] bottom-[14px] rounded-xs inset-ring-1 md:inset-x-2 md:top-2 md:bottom-4 ${on ? 'inset-ring-gold' : 'inset-ring-line'}`}
              />
              <span
                aria-hidden="true"
                className={`absolute inset-x-[7px] bottom-2.5 h-0 border-t border-dotted md:inset-x-2 md:bottom-3 ${on ? 'border-gold' : 'border-line'}`}
              />
              <span className="relative block h-[176px] w-full overflow-hidden rounded-t-[999px] rounded-b-[3px] bg-oat shadow-[0_0_0_3px_var(--color-linen-raised),0_0_0_4px_var(--color-gold)] md:h-[204px]">
                <Image src={p.image} alt="" fill sizes="214px" loading="eager" className="object-cover" />
              </span>
              <span className="mt-[13px] flex items-center gap-1.5 md:mt-4">
                <span className="serif text-[11px] leading-[14px] text-gold-ink italic tabular-nums md:text-caption">N° {p.number}</span>
                <span
                  aria-hidden="true"
                  className="size-[9px] rounded-full inset-ring-1 inset-ring-ink/15 md:size-2.5"
                  style={SWATCHES[p.swatch]}
                />
              </span>
              <span className="serif mt-[3px] block max-w-full overflow-hidden text-[15px] leading-5 font-[420] text-ellipsis whitespace-nowrap text-ink md:mt-1 md:text-[17px] md:leading-[22px]">
                {p.name}
              </span>
              <span aria-hidden="true" className="mt-[7px] mb-1.5 block h-px w-[18px] bg-gold md:mt-[9px] md:mb-2 md:w-[22px]" />
              <span className="text-[11px] leading-[14px] font-semibold tracking-[.12em] text-ink tabular-nums md:text-caption md:leading-4">
                {formatIDR(p.priceIdr)}
              </span>
            </span>
          </button>
        )
      })}
      <span aria-hidden="true" className="w-[140px] shrink-0 md:hidden" />
    </div>
  )
}
