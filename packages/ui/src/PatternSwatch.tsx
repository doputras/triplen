import type { CSSProperties } from 'react'
import { cx } from './cx'

export type FabricPattern = 'dot' | 'gingham' | 'stripe' | 'ticking' | 'solid' | 'image'

// Product swatches, copied from the Home design. Hex is allowed here: these are photo samples.
const gingham = (rgb: string): CSSProperties => ({
  backgroundColor: '#fbf6ea',
  backgroundImage: `linear-gradient(90deg,rgba(${rgb},.8) 50%,transparent 50%),linear-gradient(rgba(${rgb},.8) 50%,transparent 50%)`,
  backgroundSize: '6px 6px',
})

export const SWATCHES = {
  sky: gingham('157,191,223'),
  sage: gingham('147,168,154'),
  dot: {
    backgroundColor: '#fbf6ea',
    backgroundImage: 'radial-gradient(#b0233a 30%,transparent 33%)',
    backgroundSize: '6px 6px',
  },
  stripe: { backgroundImage: 'repeating-linear-gradient(90deg,#8ea0c9 0 3px,#fbf6ea 3px 6px)' },
  satin: { background: 'linear-gradient(135deg,#4d2341,#7a4a6a 48%,#4d2341)' },
  paisley: {
    backgroundColor: '#f2d6da',
    backgroundImage: 'radial-gradient(circle at 30% 30%,#c98a95 22%,transparent 25%)',
    backgroundSize: '8px 8px',
  },
  /** Multi-colour chip for the "Semua" (all) collection filter. */
  all: { background: 'conic-gradient(#9dbfdf 0 25%,#b0233a 0 50%,#4d2341 0 75%,#93a89a 0)' },
} satisfies Record<string, CSSProperties>

export type SwatchKey = keyof typeof SWATCHES

const SAFE_URL = /^(https?:\/\/|\/)[^"'()\s\\]+$/

/**
 * CSS for any stored swatch value: a named swatch (sky, satin…), a #hex colour, or a fabric photo URL.
 * Anything else draws nothing, so a bad value can't break the page.
 */
export function swatchStyle(value: string): CSSProperties {
  if (value in SWATCHES) return SWATCHES[value as SwatchKey]
  if (/^#[0-9a-f]{3,8}$/i.test(value)) return { backgroundColor: value }
  if (SAFE_URL.test(value)) return { backgroundImage: `url("${value}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
  return {}
}

export interface PatternSwatchProps {
  /** A named product swatch, #hex or fabric photo URL (see swatchStyle); wins over `pattern`. */
  swatch?: SwatchKey | (string & {})
  pattern?: FabricPattern
  color?: string
  ground?: string
  image?: string
  imagePosition?: string
  size?: number
  label: string
  selected?: boolean
  /** Makes the swatch a toggle button (aria-pressed). Without it the swatch is a labelled image. */
  onClick?: () => void
  className?: string
}

function patternStyle({ pattern, color = 'var(--color-fabric-sky)', ground = 'var(--color-fabric-cream)', image, imagePosition }: PatternSwatchProps): CSSProperties {
  switch (pattern) {
    case 'dot':
      return { backgroundColor: color, backgroundImage: `radial-gradient(${ground} 18%, transparent 20%)`, backgroundSize: '9px 9px' }
    case 'gingham':
      return {
        backgroundColor: ground,
        backgroundImage: `linear-gradient(90deg, ${color} 50%, transparent 50%), linear-gradient(${color} 50%, transparent 50%)`,
        backgroundSize: '10px 10px',
        backgroundBlendMode: 'multiply',
      }
    case 'stripe':
      return { backgroundColor: ground, backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 4px, transparent 4px 8px)` }
    case 'ticking':
      return { backgroundColor: ground, backgroundImage: `repeating-linear-gradient(90deg, ${color} 0 2px, transparent 2px 7px)` }
    case 'image':
      return { backgroundColor: ground, backgroundImage: `url(${image})`, backgroundSize: 'cover', backgroundPosition: imagePosition ?? 'center' }
    default:
      return { backgroundColor: color }
  }
}

export function PatternSwatch(props: PatternSwatchProps) {
  const { swatch, size = 32, label, selected, onClick, className } = props
  const fill = (
    <span
      className="block rounded-full inset-ring-1 inset-ring-ink/10"
      style={{ width: size, height: size, ...(swatch ? swatchStyle(swatch) : patternStyle(props)) }}
    />
  )
  // Unselected: 1px line + 1px gap. Selected: 2px plum piping ring, no gap. Same outer size either way.
  const ring = cx(
    'inline-flex rounded-full bg-linen-raised',
    selected ? 'border-2 border-plum' : 'border border-line p-px',
    className,
  )

  if (!onClick) {
    return (
      <span className={ring} role="img" aria-label={label} title={label}>
        {fill}
      </span>
    )
  }
  return (
    <button
      type="button"
      className={cx(
        ring,
        'relative transition-[border-color] duration-200 ease-calm',
        !selected && 'hover:border-line-strong',
        // Keeps the tap target at 44px without growing the swatch.
        "after:absolute after:top-1/2 after:left-1/2 after:size-11 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']",
      )}
      aria-pressed={!!selected}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {fill}
    </button>
  )
}
