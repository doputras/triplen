import { cx } from './cx'

export interface RicRacDividerProps {
  tone?: 'plum' | 'gold' | 'ink'
  className?: string
}

const TONE = { plum: 'text-plum', gold: 'text-gold', ink: 'text-line-strong' }

/** The wavy trim between storefront sections. One per screen. */
export function RicRacDivider({ tone = 'plum', className }: RicRacDividerProps) {
  const id = `tn-rr-${tone}`
  return (
    <div className={cx('h-3 w-full', TONE[tone], className)} aria-hidden="true">
      <svg width="100%" height="12" preserveAspectRatio="none" className="block">
        <defs>
          <pattern id={id} width="16" height="12" patternUnits="userSpaceOnUse">
            <path d="M0 6 C4 0, 4 0, 8 6 S12 12, 16 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </pattern>
        </defs>
        <rect width="100%" height="12" fill={`url(#${id})`} />
      </svg>
    </div>
  )
}
