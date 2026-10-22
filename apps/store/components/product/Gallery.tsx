'use client'

import Image from 'next/image'
import { useState } from 'react'
import { galleryViews, type GalleryView } from './crops'

// Zoomed views need a bigger source than the frame suggests.
const SIZES = '(min-width: 1024px) 720px, 100vw'

function Photo({ src, alt, view, priority }: { src: string; alt: string; view: GalleryView; priority?: boolean }) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={SIZES}
      priority={priority}
      className="object-cover"
      style={{
        objectPosition: view.position,
        transformOrigin: view.position,
        transform: view.zoom > 1 ? `scale(${view.zoom})` : undefined,
      }}
    />
  )
}

/**
 * One photo plus three zoomed details of it. Desktop shows all four; on a phone one view fills the
 * frame and the thumbnails switch between them.
 */
export function Gallery({ src, name, slug }: { src: string; name: string; slug: string }) {
  const views = galleryViews(slug)
  const [active, setActive] = useState(0)

  return (
    <div>
      <div className="grid gap-3 lg:grid-cols-3">
        {views.map((v, i) => (
          <figure
            key={v.key}
            className={`relative m-0 aspect-[4/5] overflow-hidden rounded-md bg-oat ${i === 0 ? 'lg:col-span-3' : ''} ${i === active ? '' : 'hidden lg:block'}`}
          >
            <Photo src={src} alt={i === 0 ? `${name}, tampak depan` : v.label} view={v} priority={i === 0} />
            {i > 0 && (
              <figcaption className="absolute bottom-3 left-3 rounded-full bg-linen-raised px-3 py-1 text-caption font-semibold text-ink inset-ring-1 inset-ring-line">
                {v.label}
              </figcaption>
            )}
            <span className="absolute right-2.5 bottom-2.5 rounded-full bg-linen-raised/90 px-2 py-0.5 text-caption font-semibold text-ink tabular-nums lg:hidden">
              {active + 1} / {views.length}
            </span>
          </figure>
        ))}
      </div>
      <div className="mt-2 flex gap-2 lg:hidden">
        {views.map((v, i) => (
          <button
            key={v.key}
            type="button"
            aria-label={v.label}
            aria-pressed={i === active}
            onClick={() => setActive(i)}
            className={`relative aspect-[4/5] w-16 overflow-hidden rounded-sm border-2 bg-oat transition-[border-color,opacity] duration-200 ease-calm ${
              i === active ? 'border-plum' : 'border-transparent opacity-75 hover:opacity-100'
            }`}
          >
            <Photo src={src} alt="" view={v} />
          </button>
        ))}
      </div>
    </div>
  )
}
