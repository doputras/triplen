import Image from 'next/image'
import type { CSSProperties } from 'react'

// PNG pixel sizes in each app's public/logos/, so width and height keep the artwork's aspect ratio.
const RATIO = { lockup: 1379 / 808, mark: 726 / 752 }

export interface LogoProps {
  variant?: 'lockup' | 'mark'
  ink?: 'gold' | 'night' | 'cream'
  /** Rendered height in px; the width follows the artwork's aspect ratio. */
  height?: number
  alt?: string
  src?: string
  /** Use "eager" for a logo above the fold (the store header). */
  loading?: 'eager' | 'lazy'
  className?: string
  style?: CSSProperties
}

export function Logo({ variant = 'lockup', ink = 'gold', height, alt = 'TripleN', src, loading, className, style }: LogoProps) {
  const h = height ?? (variant === 'mark' ? 48 : 56)
  return (
    <Image
      className={className}
      src={src ?? `/logos/${variant}-${ink}.png`}
      alt={alt}
      width={Math.round(h * RATIO[variant])}
      height={h}
      loading={loading}
      // Pinning the height and letting the width follow stops the rounded width attribute from skewing the ratio.
      style={{ width: 'auto', height: h, ...style }}
    />
  )
}
