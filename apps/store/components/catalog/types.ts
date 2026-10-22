import type { CatalogProduct, Collection } from '@triplen/db'
import type { SwatchKey } from '@triplen/ui'

/** The few catalog fields the storefront's client components need (keeps the RSC payload small). */
export type StoreProduct = {
  slug: string
  collectionId: string | null
  number: string
  name: string
  pattern: CatalogProduct['pattern']
  /** A named swatch, #hex or fabric photo URL: render with swatchStyle. */
  swatch: string
  inside: string
  description: string
  priceIdr: number
  image: string
  /** Precedence: Limited > Sisa sedikit > Baru. */
  badge: 'limited' | 'low' | 'new' | null
  /** Sejuk, Lembut, Jatuh (1-5). */
  comfort: [number, number, number]
  variants: { id: string; size: string; available: number }[]
}

export function toStoreProduct(p: CatalogProduct): StoreProduct {
  return {
    slug: p.slug,
    collectionId: p.collectionId,
    number: p.number,
    name: p.name,
    pattern: p.pattern,
    swatch: p.swatch,
    inside: p.inside,
    description: p.description,
    priceIdr: p.priceIdr,
    image: p.images[0],
    badge: p.isLimited ? 'limited' : p.lowStock ? 'low' : p.isNew ? 'new' : null,
    comfort: [p.comfortCool, p.comfortSoft, p.comfortDrape],
    variants: p.variants.map((v) => ({ id: v.id, size: v.size, available: v.available })),
  }
}

/** A live collection ("edisi") as the store draws it: grid separator card, home coupon and banner. */
export type StoreCollection = Pick<Collection, 'id' | 'slug' | 'number' | 'name' | 'eyebrow' | 'headline' | 'headlineAccent' | 'blurb' | 'ctaLabel' | 'image'>

export const toStoreCollection = ({ id, slug, number, name, eyebrow, headline, headlineAccent, blurb, ctaLabel, image }: Collection): StoreCollection => ({
  id,
  slug,
  number,
  name,
  eyebrow,
  headline,
  headlineAccent,
  blurb,
  ctaLabel,
  image,
})

export const MOTIFS = [
  { key: 'all', label: 'Semua', swatch: 'all' },
  { key: 'gingham', label: 'Gingham', swatch: 'sky' },
  { key: 'dot', label: 'Polkadot', swatch: 'dot' },
  { key: 'stripe', label: 'Garis', swatch: 'stripe' },
  { key: 'satin', label: 'Satin', swatch: 'satin' },
  { key: 'dress', label: 'Dress', swatch: 'paisley' },
] as const satisfies readonly { key: string; label: string; swatch: SwatchKey }[]

export type MotifKey = (typeof MOTIFS)[number]['key']

export const SORTS = [
  { key: 'terbaru', label: 'Terbaru', aria: 'Terbaru' },
  { key: 'termurah', label: 'Harga ↑', aria: 'Harga termurah dulu' },
  { key: 'termahal', label: 'Harga ↓', aria: 'Harga termahal dulu' },
] as const

export type SortKey = (typeof SORTS)[number]['key']

/** Validates a URL value against the allowed keys. */
export function oneOf<T extends string>(keys: readonly T[], value: string | string[] | undefined, fallback: T): T {
  return keys.find((k) => k === value) ?? fallback
}
