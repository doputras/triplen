import type { CatalogProduct } from '@triplen/db'
import type { BadgeProps } from '@triplen/ui'

type ProductBadge = { label: string; tone: NonNullable<BadgeProps['tone']> }

export function productBadges(p: Pick<CatalogProduct, 'soldOut' | 'isLimited' | 'lowStock' | 'isNew'>): ProductBadge[] {
  const out: ProductBadge[] = []
  if (p.soldOut) out.push({ label: 'Habis', tone: 'soldout' })
  if (p.isLimited) out.push({ label: 'Limited', tone: 'limited' })
  if (p.lowStock) out.push({ label: 'Sisa sedikit', tone: 'limited' })
  if (p.isNew) out.push({ label: 'Baru', tone: 'new' })
  return out
}
