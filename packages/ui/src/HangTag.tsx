import { CareLabel } from './CareLabel'
import { cx } from './cx'
import { formatIDR } from './format'
import type { IconName } from './Icon'
import { Logo } from './Logo'

export interface HangTagProps {
  side?: 'front' | 'back'
  product?: string
  cut?: string
  size?: string
  care?: IconName[]
  composition?: string
  price?: number
  sku?: string
  tagline?: string
}

/** 50 x 90 mm hang tag at 4px per mm. */
export function HangTag({
  side = 'front',
  product = 'Sky Gingham Set',
  cut = 'SHORT SLEEVE · LONG LEGS',
  size = 'M',
  care,
  composition = '100% katun',
  price,
  sku = 'TN-SKYG-SSLL-M',
  tagline = 'Refined comfort.',
}: HangTagProps) {
  const front = side === 'front'
  return (
    <div
      role="img"
      aria-label={`Hang tag TripleN, ${front ? 'depan' : 'belakang'}`}
      className={cx(
        'relative box-border flex h-90 w-50 flex-col rounded-t-lg rounded-b-xs px-6 pb-6 shadow-lift',
        front
          ? 'items-center justify-center gap-6 bg-plum-deep pt-14 text-on-plum-deep'
          : 'items-start gap-1.5 bg-linen-raised pt-12 text-ink',
      )}
    >
      <span className="absolute top-5 left-1/2 -ml-2 size-4 rounded-full bg-linen inset-ring-[1.5px] inset-ring-gold" />
      {front ? (
        <>
          <div className="pointer-events-none absolute inset-2 rounded-t-[12px] rounded-b-xs border border-gold opacity-70" />
          <Logo variant="mark" ink="gold" height={112} alt="" />
          <p className="serif m-0 text-[18px] leading-6 text-on-plum-deep italic">{tagline}</p>
        </>
      ) : (
        <>
          <p className="eyebrow m-0 mt-2 text-ink-muted">{cut}</p>
          <p className="serif m-0 text-[19px] leading-6 font-[450]">{product}</p>
          <div className="my-2 flex w-full items-baseline gap-2 border-y border-line py-2">
            <span className="text-caption text-ink-muted">Size</span>
            <strong className="text-[28px] leading-8 font-bold tracking-[-.02em]">{size}</strong>
          </div>
          <CareLabel compact items={care} />
          <p className="m-0 flex w-full items-baseline justify-between text-caption text-ink-muted">
            <span>{composition}</span>
            {price != null && <strong className="text-body-sm font-bold text-ink">{formatIDR(price)}</strong>}
          </p>
          <div className="mt-auto flex w-full flex-col gap-1 text-[10px] tracking-[.08em] text-ink-muted tabular-nums">
            <span
              aria-hidden="true"
              className="h-7 bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_1px,transparent_1px_3px,var(--color-ink)_3px_5px,transparent_5px_6px,var(--color-ink)_6px_7px,transparent_7px_10px)]"
            />
            <span>{sku}</span>
          </div>
        </>
      )}
    </div>
  )
}
