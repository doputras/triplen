import { Badge } from '@triplen/ui'
import type { StoreProduct } from './types'

export const BADGE_LABEL = { limited: 'Limited', low: 'Sisa sedikit', new: 'Baru' } as const

/** Limited (gold) > Sisa sedikit (danger) > Baru (plum). */
export function ProductBadge({ badge, className }: { badge: NonNullable<StoreProduct['badge']>; className?: string }) {
  if (badge === 'low') {
    // ponytail: @triplen/ui Badge has no danger tone yet; same classes as Badge. Add tone="danger" there and drop this branch.
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-xs bg-danger-soft px-2 py-0.5 text-[11px] leading-4 font-semibold tracking-[.06em] text-danger uppercase ${className ?? ''}`}
      >
        {BADGE_LABEL.low}
      </span>
    )
  }
  return (
    <Badge tone={badge} className={className}>
      {BADGE_LABEL[badge]}
    </Badge>
  )
}
