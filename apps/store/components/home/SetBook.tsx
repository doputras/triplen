'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import type { StoreProduct } from '../catalog/types'

type SetBookState = { products: StoreProduct[]; selected: StoreProduct; select: (slug: string) => void }

const SetBookContext = createContext<SetBookState | null>(null)

/** Shares "which set is open" between the fan of cards in the hero and the spotlight panel below it. */
export function SetBook({ products, initialSlug, children }: { products: StoreProduct[]; initialSlug: string; children: ReactNode }) {
  const [slug, select] = useState(initialSlug)
  const selected = products.find((p) => p.slug === slug) ?? products[0]
  return <SetBookContext value={{ products, selected, select }}>{children}</SetBookContext>
}

export function useSetBook(): SetBookState {
  const ctx = useContext(SetBookContext)
  if (!ctx) throw new Error('useSetBook must be used inside <SetBook>')
  return ctx
}
