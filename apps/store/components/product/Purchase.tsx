'use client'

import Link from 'next/link'
import { createContext, use, useState, useTransition, type ReactNode } from 'react'
import { Button, InlineMessage, PriceTag, SizePicker } from '@triplen/ui'
import { addToBag } from '@/app/actions/bag'

type Variant = { id: string; size: string; available: number }

type State = {
  slug: string
  name: string
  priceIdr: number
  variants: Variant[]
  whatsapp: string
  size: string | null
  pending: boolean
  added: boolean
  error: string | null
  pick: (size: string) => void
  add: () => void
}

const PurchaseContext = createContext<State | null>(null)

function usePurchase() {
  const state = use(PurchaseContext)
  if (!state) throw new Error('Render this inside <Purchase>.')
  return state
}

/**
 * The page's <main>. Holds the chosen size and the add-to-bag call, so the size picker, the
 * desktop button and the mobile sticky bar stay in step. The sticky bar lives here (last child, sticky to
 * the viewport bottom) so it follows the page and rests above the footer instead of covering it.
 */
export function Purchase(props: { slug: string; name: string; priceIdr: number; variants: Variant[]; whatsapp: string; children: ReactNode }) {
  const { children, ...product } = props
  const [size, setSize] = useState<string | null>(null)
  const [added, setAdded] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const variant = product.variants.find((v) => v.size === size)

  const state: State = {
    ...product,
    size,
    pending,
    added,
    error,
    pick(next) {
      setSize(next)
      setAdded(false)
      setError(null)
    },
    add() {
      if (!variant) return
      setError(null)
      start(async () => {
        const r = await addToBag(variant.id)
        if (r.ok) setAdded(true)
        else setError(r.message)
      })
    },
  }

  return (
    <PurchaseContext value={state}>
      <main>
        {children}
        <div className="sticky bottom-0 z-20 flex items-center gap-3 border-t border-line bg-linen-raised px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lift lg:hidden">
          <PriceTag price={product.priceIdr} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <AddButton />
          </div>
        </div>
      </main>
    </PurchaseContext>
  )
}

function guide() {
  const el = document.getElementById('ukuran')
  if (el instanceof HTMLDetailsElement) el.open = true
  el?.scrollIntoView()
}

export function SizeSelect() {
  const { slug, name, variants, whatsapp, size, added, error, pick } = usePurchase()
  const soldOut = new Intl.ListFormat('id', { type: 'conjunction' }).format(variants.filter((v) => v.available === 0).map((v) => v.size))
  const notify = `https://wa.me/${whatsapp}?text=${encodeURIComponent(`Halo TripleN, kabari aku saat ${name} ukuran ${soldOut} tersedia.`)}`

  return (
    <div className="flex flex-col gap-3">
      <SizePicker
        name={`size-${slug}`}
        sizes={variants.map((v) => ({ size: v.size, available: v.available > 0 }))}
        value={size}
        onChange={pick}
        onGuide={guide}
        note="Model memakai ukuran M · tinggi 165 cm. Potongan santai, pilih ukuran biasamu."
      />
      {soldOut && (
        <p className="m-0 text-body-sm text-danger">
          Ukuran {soldOut} sedang habis.{' '}
          <a href={notify} target="_blank" rel="noopener noreferrer" className="font-semibold text-danger underline underline-offset-[3px]">
            Kabari aku saat tersedia<span className="sr-only"> (WhatsApp, tab baru)</span>
          </a>
        </p>
      )}
      {added && (
        <InlineMessage tone="success">
          Ada di keranjangmu.{' '}
          <Link href="/keranjang" className="font-semibold underline underline-offset-[3px]">
            Lihat keranjang
          </Link>
        </InlineMessage>
      )}
      {error && <InlineMessage tone="danger">{error}</InlineMessage>}
    </div>
  )
}

export function AddButton() {
  const { size, pending, added, add } = usePurchase()
  if (added) {
    return (
      <Button variant="secondary" size="lg" full icon="check" href="/keranjang">
        Lihat keranjang
      </Button>
    )
  }
  return (
    <Button size="lg" full disabled={!size || pending} aria-busy={pending} onClick={add}>
      {pending ? 'Menambahkan…' : size ? 'Tambah set ke keranjang' : 'Pilih ukuran dulu'}
    </Button>
  )
}
