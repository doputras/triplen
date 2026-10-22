'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useMemo, useSyncExternalStore } from 'react'
import { formatIDR } from '@triplen/ui'
import type { StoreProduct } from '../catalog/types'

const KEY = 'tn_recent'

function subscribe(onChange: () => void) {
  window.addEventListener('storage', onChange)
  return () => window.removeEventListener('storage', onChange)
}

function read(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null // storage blocked (private mode, site data off)
  }
}

/**
 * "Yang masih kamu pikirkan": the sets this visitor opened last. The product page keeps the slugs in
 * localStorage (JSON array, newest first, max 8); they're matched against the catalog already on the page.
 */
export function RecentlyViewed({ products }: { products: StoreProduct[] }) {
  const stored = useSyncExternalStore(subscribe, read, () => null)
  const recent = useMemo(() => {
    let slugs: unknown
    try {
      slugs = JSON.parse(stored ?? '[]')
    } catch {
      return []
    }
    if (!Array.isArray(slugs)) return []
    return [...new Set(slugs)]
      .slice(0, 8)
      .flatMap((slug) => products.find((p) => p.slug === slug) ?? [])
  }, [stored, products])

  if (recent.length === 0) return null

  return (
    <section aria-labelledby="recent" className="mx-auto max-w-[1280px] px-4 pt-11 md:px-[clamp(16px,4vw,40px)] md:pt-16">
      <h2 id="recent" className="serif m-0 text-heading-2 font-[420]">
        Yang masih kamu pikirkan
      </h2>
      <p className="m-0 mb-4 text-body-sm text-ink-muted">Dari yang terakhir kamu lihat.</p>
      <ul className="m-0 grid list-none grid-cols-2 gap-x-3 gap-y-[22px] p-0 md:grid-cols-4 md:gap-x-[22px]">
        {recent.map((p) => (
          <li key={p.slug} className="min-w-0">
            <Link href={`/set/${p.slug}`} className="flex flex-col gap-1.5 text-ink no-underline">
              <span className="relative block aspect-[4/5] overflow-hidden rounded-md bg-oat">
                <Image src={p.image} alt={p.name} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover opacity-90" />
                <span className="serif absolute top-2 left-2 rounded-full bg-linen-raised/90 px-2 py-px text-[11px] text-gold-ink italic tabular-nums">
                  No. {p.number}
                </span>
              </span>
              <span className="serif text-base leading-[21px] font-[450]">{p.name}</span>
              <span className="text-[14px] font-semibold tabular-nums">{formatIDR(p.priceIdr)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
