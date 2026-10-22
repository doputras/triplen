import Image from 'next/image'
import { STORE_URL } from '@/lib/store-url'
import { cx } from './cx'

// Product photos are served by the store app. ponytail: unoptimized and absolute, so no remotePatterns config is needed;
// copy the photos into this app's public/ (or Supabase Storage) when the store moves off localhost.

/** A 4:5 product thumbnail (decorative: the product name always sits next to it). */
export function ProductThumb({ image, width = 36, className }: { image?: string | null; width?: number; className?: string }) {
  const height = Math.round(width * 1.25)
  const box = cx('shrink-0 rounded-xs bg-oat', className)
  if (!image) return <span className={cx(box, 'inline-block')} style={{ width, height }} aria-hidden="true" />
  return (
    <Image
      src={image.startsWith('/') ? `${STORE_URL}${image}` : image}
      alt=""
      width={width}
      height={height}
      unoptimized
      className={cx(box, 'object-cover')}
      style={{ width, height }}
    />
  )
}
