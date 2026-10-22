import Image from 'next/image'
import { cx } from './cx'

export interface DetailCalloutProps {
  /** A photo; the crop is made with `zoom` and `position`, so one photo can serve several callouts. */
  image: string
  label: string
  shape?: 'rect' | 'round'
  /** 1 shows the whole photo; larger values crop in. */
  zoom?: number
  /** Where the crop is centred, as CSS object-position ("30% 20%"). */
  position?: string
  alt?: string
  className?: string
}

export function DetailCallout({ image, label, shape = 'rect', zoom = 1, position = 'center', alt, className }: DetailCalloutProps) {
  const round = shape === 'round'
  return (
    <figure className={cx('m-0 flex w-40 flex-col items-center gap-2', className)}>
      <div
        className={cx(
          'relative overflow-hidden bg-oat inset-ring-1 inset-ring-line',
          round ? 'aspect-square w-30 rounded-full' : 'aspect-3/2 w-full rounded-md',
        )}
      >
        <Image
          src={image}
          alt={alt ?? (zoom > 1 ? label : '')}
          fill
          sizes="160px"
          className="object-cover"
          style={{ objectPosition: position, transformOrigin: position, transform: zoom > 1 ? `scale(${zoom})` : undefined }}
        />
      </div>
      <figcaption className="rounded-full bg-linen-raised px-3 py-1 text-caption font-semibold text-ink inset-ring-1 inset-ring-line">
        {label}
      </figcaption>
    </figure>
  )
}
