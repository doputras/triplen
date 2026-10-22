import type { ReactNode } from 'react'
import { Icon } from '@triplen/ui'
import { cx } from './cx'
import { SampleDataLabel } from './SampleDataLabel'
import { Sparkline } from './Sparkline'
import { StatusPill } from './StatusPill'

export interface KpiCardProps {
  label: string
  value: string
  /** One quiet line under the value: "118 baru bulan ini". */
  sub?: ReactNode
  /** A change pill: "+12% vs Sep". up = good, down = bad, flat = neutral. */
  delta?: { text: string; trend: 'up' | 'down' | 'flat' }
  spark?: number[]
  /** sm: Marketing and mobile tiles. md: Overview, Inventory, CRM, Leads. lg: Finance. */
  size?: 'sm' | 'md' | 'lg'
  /** danger colours the value ("7 SKU" to restock); dark is the plum-deep hero card (Finance cash). */
  tone?: 'default' | 'danger' | 'dark'
  /** Shows the "Data contoh" label on this card. */
  sample?: boolean
  className?: string
}

const SIZE = {
  sm: { box: 'px-4 py-3.5', label: 'text-caption', value: 'text-[21px] leading-7' },
  md: { box: 'px-[18px] py-4', label: 'text-body-sm', value: 'text-[24px] leading-[30px]' },
  lg: { box: 'p-[18px]', label: 'text-body-sm', value: 'text-[26px] leading-[34px]' },
} as const
const DELTA_TONE = { up: 'success', down: 'danger', flat: 'neutral' } as const

/** One headline number. Render several inside <KpiGrid>. */
export function KpiCard({ label, value, sub, delta, spark, size = 'md', tone = 'default', sample, className }: KpiCardProps) {
  const dark = tone === 'dark'
  const s = SIZE[size]
  return (
    <div
      className={cx(
        'relative flex flex-col gap-1.5 overflow-hidden rounded-md border',
        dark ? 'border-transparent bg-plum-deep text-on-plum-deep' : 'border-line bg-linen-raised',
        s.box,
        className,
      )}
    >
      <dt className={cx(s.label, dark ? 'text-on-plum-deep/80' : 'text-ink-muted')}>{label}</dt>
      <dd className="m-0 flex flex-col gap-1.5">
        <span className={cx('font-semibold tracking-[-0.01em] tabular-nums', s.value, tone === 'danger' && 'text-danger')}>{value}</span>
        {sub && <span className={cx('text-caption tabular-nums', dark ? 'text-on-plum-deep/80' : 'text-ink-muted')}>{sub}</span>}
        {(delta || spark) && (
          <span className="flex items-end justify-between gap-2">
            {delta ? <StatusPill tone={DELTA_TONE[delta.trend]} size="md" className="tabular-nums">{delta.text}</StatusPill> : <span />}
            {spark && <Sparkline values={spark} />}
          </span>
        )}
        {sample && <SampleDataLabel className="self-start" />}
      </dd>
      {dark && <Icon name="sparkle" size={14} className="absolute top-4 right-4 text-gold" />}
    </div>
  )
}

const COLS = {
  4: 'gap-4 grid-cols-2 min-[1101px]:grid-cols-4',
  5: 'gap-4 grid-cols-2 min-[561px]:grid-cols-3 min-[1181px]:grid-cols-5',
  6: 'grid-cols-2 min-[561px]:grid-cols-3 min-[1181px]:grid-cols-6 gap-3',
} as const

/** The row of KpiCards at the top of a screen. 4, 5 or 6 columns on desktop, 3 or 2 on smaller screens. */
export function KpiGrid({ cols = 5, sample, label, children }: { cols?: 4 | 5 | 6; sample?: boolean; label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {sample && <SampleDataLabel className="self-start" />}
      <dl aria-label={label} className={cx('m-0 grid', COLS[cols])}>
        {children}
      </dl>
    </div>
  )
}
