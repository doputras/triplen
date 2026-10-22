'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState, useTransition, type KeyboardEvent } from 'react'
import { Icon, formatIDR, swatchStyle } from '@triplen/ui'
import { addToBag } from '@/app/actions/bag'
import { PhotoCrop, CROPS } from './PhotoCrop'
import { BADGE_LABEL, ProductBadge } from './ProductBadge'
import type { StoreProduct } from './types'

const SIZES = '(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw'

/**
 * One product in the grid. The quick-add button never adds a size the customer didn't pick:
 * the first tap opens a size row over the photo, and choosing a size adds that variant.
 */
export function CatalogCard({ product, eager = false, className }: { product: StoreProduct; eager?: boolean; className?: string }) {
  const { name, slug, variants } = product
  const [open, setOpen] = useState(false)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, startTransition] = useTransition()
  const trigger = useRef<HTMLButtonElement>(null)
  const panelId = `quick-${slug}`

  function add(variantId: string) {
    startTransition(async () => {
      const result = await addToBag(variantId)
      if (result.ok) {
        setAdded(true)
        setError(null)
        setOpen(false)
        trigger.current?.focus()
      } else {
        setError(result.message)
      }
    })
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && open) {
      setOpen(false)
      trigger.current?.focus()
    }
  }

  return (
    <article
      onKeyDown={onKeyDown}
      className={`group/card relative grid min-w-0 grid-cols-1 content-start gap-y-2 md:gap-y-2.5 ${className ?? ''}`}
    >
      {/* The photo link is a mouse convenience; the name below is the keyboard and screen-reader link. */}
      <Link
        href={`/set/${slug}`}
        tabIndex={-1}
        aria-hidden="true"
        className="relative col-start-1 row-start-1 block aspect-[4/5] overflow-hidden rounded-md bg-oat"
      >
        <Image src={product.image} alt="" fill sizes={SIZES} loading={eager ? 'eager' : 'lazy'} className="object-cover" />
        <span className="absolute inset-0 opacity-0 transition-opacity duration-300 ease-calm group-hover/card:opacity-100">
          <PhotoCrop src={product.image} sizes={SIZES} {...CROPS.collar} />
        </span>
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-md transition-shadow duration-200 group-hover/card:shadow-[inset_0_0_0_8px_transparent,inset_0_0_0_9.5px_var(--color-gold)]"
        />
        <span className="serif absolute top-2 left-2 rounded-full bg-linen-raised/90 px-2 py-px text-[11px] text-ink italic tabular-nums md:top-3 md:left-3 md:px-2.5 md:text-caption">
          No. {product.number}
        </span>
        {product.badge && (
          <ProductBadge badge={product.badge} className="absolute bottom-2 left-2 md:top-3 md:right-3 md:bottom-auto md:left-auto" />
        )}
      </Link>

      <div className="col-start-1 row-start-2 min-w-0 md:pr-12">
        <Link
          href={`/set/${slug}`}
          className="serif block text-base leading-[21px] font-[450] text-ink no-underline hover:underline md:text-[18px] md:leading-6"
        >
          {name}
          {product.badge && <span className="sr-only">, {BADGE_LABEL[product.badge]}</span>}
        </Link>
        <div className="text-caption text-ink-muted md:text-body-sm">{product.inside}</div>
        <div className="mt-1 flex items-center gap-2">
          <span className="text-[14px] font-semibold tabular-nums md:text-[15px]">{formatIDR(product.priceIdr)}</span>
          <span
            aria-hidden="true"
            className="size-3 rounded-full inset-ring-1 inset-ring-ink/15"
            style={swatchStyle(product.swatch)}
          />
        </div>
      </div>

      {open && (
        <div
          id={panelId}
          role="group"
          aria-label={`Pilih ukuran ${name}`}
          className="z-10 col-start-1 row-start-1 mx-1.5 mb-[50px] self-end rounded-sm bg-linen-raised/95 p-1.5 shadow-lift md:mb-1.5"
        >
          <p className="m-0 mb-1 text-[11px] leading-4 font-semibold text-ink-muted">Pilih ukuran</p>
          <div className="flex flex-wrap gap-1">
            {variants.map((v) => {
              const out = v.available < 1
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-label={out ? `${v.size}, habis` : v.size}
                  aria-disabled={out || undefined}
                  disabled={pending}
                  onClick={() => !out && add(v.id)}
                  className={`relative inline-flex min-h-11 min-w-11 items-center justify-center overflow-hidden rounded-sm border px-2 text-label font-semibold tabular-nums transition-[border-color] duration-200 ease-calm ${
                    out
                      ? 'cursor-not-allowed border-line text-ink-muted'
                      : 'border-line-strong bg-linen-raised text-ink hover:border-ink'
                  }`}
                >
                  {v.size}
                  {out && (
                    <svg aria-hidden="true" className="absolute inset-0 size-full text-line-strong" viewBox="0 0 10 10" preserveAspectRatio="none">
                      <path d="M0 10L10 0" stroke="currentColor" strokeWidth="0.3" />
                    </svg>
                  )}
                </button>
              )
            })}
          </div>
          {error && (
            <p role="alert" className="m-0 mt-1.5 text-body-sm text-danger">
              {error}
            </p>
          )}
        </div>
      )}

      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={added ? `${name} ada di keranjang. Tambah ukuran lain` : `Tambah ${name} ke keranjang`}
        onClick={() => setOpen((o) => !o)}
        className="z-10 col-start-1 row-start-1 flex size-11 items-center justify-center justify-self-end self-end md:row-start-2 md:self-start"
      >
        <span
          className={`flex size-[34px] items-center justify-center rounded-full border-[1.5px] transition-colors duration-200 ease-calm md:size-11 md:rounded-sm ${
            added
              ? 'border-transparent bg-success-soft text-success'
              : 'border-plum bg-linen-raised/95 text-plum md:bg-transparent'
          }`}
        >
          {added ? (
            <Icon name="check" size={18} strokeWidth={2} />
          ) : (
            <>
              <Icon name="plus" size={18} className="md:hidden" />
              <Icon name="bag" size={20} className="max-md:hidden" />
            </>
          )}
        </span>
      </button>
    </article>
  )
}
