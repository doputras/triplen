import Image from 'next/image'

/** A zoomed crop of one product photo (collar, hem...). Each product has a single photo, so extra gallery slots are crops of it. */
export function PhotoCrop({
  src,
  position,
  zoom,
  sizes,
  className,
}: {
  src: string
  /** CSS object-position, also the zoom origin ("48% 30%"). */
  position: string
  zoom: number
  sizes: string
  className?: string
}) {
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      className={className ?? 'object-cover'}
      style={{ objectPosition: position, transformOrigin: position, transform: `scale(${zoom})` }}
    />
  )
}

/** Where the two detail crops of a photo land: the collar and the hem. */
export const CROPS = {
  collar: { position: '48% 30%', zoom: 2.3 },
  hem: { position: '50% 62%', zoom: 2 },
} as const
