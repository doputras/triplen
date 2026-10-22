import type { ReactNode } from 'react'
import { cx } from '../admin/cx'

export interface PageHeaderProps {
  /** Small uppercase kicker above the title: the section, a date, a warehouse. */
  eyebrow?: string
  title: string
  /** Italic closing word(s), as in the design: title "Produk &", accent "stok" -> "Produk & stok". */
  accent?: string
  /** Buttons, search, status chips; wraps under the title on narrow screens. */
  actions?: ReactNode
  /** Under 860px, draw the header as the dark hero band that the phone Ringkasan uses (pair it with a card that overlaps it). */
  mobileHero?: boolean
}

/**
 * The top of every studio page. Pages put it first inside the shell's content area and also export
 * `metadata = { title: '...' }` (the layout's template adds "· TripleN Studio"); the nav highlight comes from the URL.
 */
export function PageHeader({ eyebrow, title, accent, actions, mobileHero }: PageHeaderProps) {
  return (
    <div
      className={cx(
        'flex flex-wrap items-end justify-between gap-4',
        mobileHero && 'max-[860px]:-mx-4 max-[860px]:-mt-7 max-[860px]:bg-plum-deep max-[860px]:px-4 max-[860px]:pt-3 max-[860px]:pb-16 max-[860px]:text-on-plum-deep',
      )}
    >
      <div>
        {eyebrow && <div className={cx('eyebrow mb-1.5', mobileHero ? 'text-ink-muted max-[860px]:text-on-plum-deep/85' : 'text-ink-muted')}>{eyebrow}</div>}
        <h1 className="serif m-0 text-heading-1 font-[380]">
          {title}
          {accent && (<>{' '}<em className="font-[380]">{accent}</em></>)}
        </h1>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}
