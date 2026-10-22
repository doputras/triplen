'use client'

import { createContext, useContext, useState, type ReactNode } from 'react'
import type { StoreCollection, StoreProduct } from '../catalog/types'

type EditionBookState = {
  collections: StoreCollection[]
  selected: StoreCollection
  select: (id: string) => void
  /** The visible sets of one collection, in store order. */
  setsOf: (id: string) => StoreProduct[]
}

const EditionBookContext = createContext<EditionBookState | null>(null)

/**
 * Shares "which edition is open" between the coupon fan in the hero, the edition banner and the edition's sets row.
 * `collections` are the live ones, newest first; it opens on `initialId` or the newest. Render it only with at least one.
 */
export function EditionBook({
  collections,
  products,
  initialId,
  children,
}: {
  collections: StoreCollection[]
  products: StoreProduct[]
  initialId?: string
  children: ReactNode
}) {
  const [id, select] = useState(initialId ?? collections[0].id)
  const selected = collections.find((c) => c.id === id) ?? collections[0]
  const setsOf = (collectionId: string) => products.filter((p) => p.collectionId === collectionId)
  return <EditionBookContext value={{ collections, selected, select, setsOf }}>{children}</EditionBookContext>
}

export function useEditionBook(): EditionBookState {
  const ctx = useContext(EditionBookContext)
  if (!ctx) throw new Error('useEditionBook must be used inside <EditionBook>')
  return ctx
}
