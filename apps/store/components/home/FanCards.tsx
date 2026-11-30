'use client'

import Image from 'next/image'
import { useEffect, useRef, type CSSProperties } from 'react'
import { arrowKeys } from '../catalog/radio'
import { useEditionBook } from './EditionBook'

// Fan angle per step from the middle card (which sits flat): small on phones, wider from md. Seven cards span ±5° / ±10°.
const TILT_SM = 5 / 3
const TILT_MD = 10 / 3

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

/**
 * The edition coupons: one card per live collection, fanned like an open book (at most seven, the newest first).
 * Pick one and the banner and sets row below open that edition.
 */
export function FanCards() {
  const { collections, selected, select, setsOf } = useEditionBook()
  const track = useRef<HTMLDivElement>(null)
  const coupons = collections // the home page passes at most 7
  const middle = (coupons.length - 1) / 2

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
      aria-label="Edisi koleksi"
      className="flex snap-x snap-mandatory overflow-x-auto pt-10 pb-[132px] pl-[104px] [scrollbar-width:none] md:snap-none md:justify-center-safe md:pt-16 md:pr-10 md:pb-[170px] md:pl-[110px] [&::-webkit-scrollbar]:hidden"
    >
      {coupons.map((c, i) => {
        const on = c.id === selected.id
        const step = i - middle
        const sets = setsOf(c.id).length
        return (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={`${c.name}, edisi ${c.number}, ${sets} set`}
            tabIndex={on ? 0 : -1}
            onClick={() => select(c.id)}
            onKeyDown={arrowKeys}
            className={`relative -mr-[38px] h-[312px] w-[182px] shrink-0 snap-center p-0 text-center transition-[transform,filter] duration-[360ms] ease-calm md:mr-0 md:-ml-[68px] md:h-[360px] md:w-[214px] ${POSE}`}
            style={
              {
                '--r': `${step * TILT_SM}deg`,
                '--rd': `${step * TILT_MD}deg`,
                '--yd': `${Math.abs(step * TILT_MD) * 1.4}px`,
                zIndex: on ? 20 : 10 - Math.round(Math.abs(step)),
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
                <Image src={c.image} alt="" fill sizes="214px" loading="eager" className="object-cover" />
              </span>
              <span className="mt-[13px] flex items-center gap-1.5 md:mt-4">
                <span className="serif text-[11px] leading-[14px] text-gold-ink italic tabular-nums md:text-caption">Edisi N° {c.number}</span>
              </span>
              <span className="serif mt-[3px] block max-w-full overflow-hidden text-[15px] leading-5 font-[420] text-ellipsis whitespace-nowrap text-ink md:mt-1 md:text-[17px] md:leading-[22px]">
                {c.name}
              </span>
              <span aria-hidden="true" className="mt-[7px] mb-1.5 block h-px w-[18px] bg-gold md:mt-[9px] md:mb-2 md:w-[22px]" />
              <span className="text-[11px] leading-[14px] font-semibold tracking-[.12em] text-ink tabular-nums md:text-caption md:leading-4">{sets} set</span>
            </span>
          </button>
        )
      })}
      <span aria-hidden="true" className="w-[140px] shrink-0 md:hidden" />
    </div>
  )
}
