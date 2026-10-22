'use client'

// Gallery demos that need event handlers, so they have to live on the client.
import { useState } from 'react'
import { PatternSwatch, ProductCard, SizePicker, SWATCHES, type SwatchKey } from '@triplen/ui'

export function SwatchDemo() {
  const [picked, setPicked] = useState<SwatchKey>('sky')
  return (
    <div className="flex flex-wrap items-center gap-2">
      {(Object.keys(SWATCHES) as SwatchKey[]).map((key) => (
        <PatternSwatch key={key} swatch={key} label={key} selected={picked === key} onClick={() => setPicked(key)} />
      ))}
      <span className="text-body-sm text-ink-muted">selected: {picked}</span>
    </div>
  )
}

export function SizeDemo({ name }: { name: string }) {
  const [size, setSize] = useState<string | null>(null)
  const [guide, setGuide] = useState(0)
  return (
    <SizePicker
      name={name}
      sizes={[{ size: 'S' }, { size: 'M' }, { size: 'L' }, { size: 'XL', available: false }, { size: 'XXL' }]}
      value={size}
      onChange={setSize}
      onGuide={() => setGuide((n) => n + 1)}
      note={`Controlled: ${size ?? 'none'}. Panduan ukuran opened ${guide} times.`}
    />
  )
}

export function WishlistCardDemo() {
  const [on, setOn] = useState(false)
  return (
    <ProductCard
      image="/products/plum-satin-set.jpg"
      cut="Long sleeve · Long legs"
      name="Plum Satin Set"
      price={429000}
      badge="Limited"
      badgeTone="limited"
      href="#"
      wishlisted={on}
      onWishlist={() => setOn((v) => !v)}
    />
  )
}
