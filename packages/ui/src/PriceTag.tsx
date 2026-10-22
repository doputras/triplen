import { cx } from './cx'
import { formatIDR } from './format'

export interface PriceTagProps {
  price: number
  compareAt?: number
  size?: 'md' | 'lg'
  showSaving?: boolean
  className?: string
}

export function PriceTag({ price, compareAt, size = 'md', showSaving = true, className }: PriceTagProps) {
  const sale = compareAt !== undefined && compareAt > price
  const pct = sale ? Math.round((1 - price / compareAt) * 100) : 0
  return (
    <div className={cx('flex flex-wrap items-baseline gap-2 tabular-nums', className)}>
      <span
        className={cx(
          'font-semibold',
          size === 'lg' ? 'text-[20px] leading-7' : 'text-price',
          sale ? 'text-plum' : 'text-ink',
        )}
      >
        {formatIDR(price)}
      </span>
      {sale && (
        <s className="text-body-sm text-ink-muted">
          <span className="sr-only">Harga sebelumnya </span>
          {formatIDR(compareAt)}
        </s>
      )}
      {sale && showSaving && <span className="text-caption font-semibold text-plum">Hemat {pct}%</span>}
    </div>
  )
}
