import { PatternSwatch } from '@triplen/ui'
import { Panel } from '../admin/Panel'
import { ProgressBar } from '../admin/ProgressBar'
import { SampleDataLabel } from '../admin/SampleDataLabel'
import { StatusPill } from '../admin/StatusPill'
import { cx } from '../admin/cx'
import { PRODUCTION_ORDERS, RAW_MATERIALS } from '@/app/(studio)/produk/sample-data'

/** Progress of one production step: full, half or empty. */
function StepBar({ progress }: { progress: number }) {
  return (
    <span
      className={cx('block h-1 rounded-full', progress >= 1 ? 'bg-plum' : progress <= 0 && 'bg-oat')}
      style={progress > 0 && progress < 1 ? { background: `linear-gradient(90deg, var(--color-plum) ${progress * 100}%, var(--color-oat) ${progress * 100}%)` } : undefined}
    />
  )
}

/** Production orders to the tailors, sample data until purchase orders exist. */
export function ProductionPanel() {
  return (
    <Panel title="Produksi berjalan" action={<SampleDataLabel />}>
      <ul className="m-0 list-none p-0">
        {PRODUCTION_ORDERS.map((o) => (
          <li key={o.no} className="flex flex-col gap-2 border-t border-line py-3.5">
            <div className="flex justify-between gap-2.5">
              <span>
                <span className="font-bold tabular-nums">{o.no}</span> · {o.what}
              </span>
              <StatusPill>{o.stage}</StatusPill>
            </div>
            <ol aria-label="Tahap produksi" className="m-0 grid list-none grid-cols-4 gap-1 p-0">
              {o.steps.map(([label, progress]) => (
                <li key={label} className="flex flex-col gap-1 text-[11px] leading-[14px] text-ink-muted">
                  <StepBar progress={progress} />
                  {label}
                  <span className="sr-only">{progress >= 1 ? ', selesai' : progress > 0 ? ', berjalan' : ', belum mulai'}</span>
                </li>
              ))}
            </ol>
            <div className="text-caption text-ink-muted tabular-nums">{o.meta}</div>
          </li>
        ))}
      </ul>
    </Panel>
  )
}

/** Fabric and trim on hand, sample data until raw materials are tracked. */
export function RawMaterialsPanel() {
  return (
    <Panel title="Bahan baku & trim" subtitle="1 set ≈ 2,6 m kain" action={<SampleDataLabel />}>
      <ul className="m-0 list-none p-0">
        {RAW_MATERIALS.map((r) => (
          <li key={r.name} className="grid grid-cols-[28px_1fr_minmax(48px,120px)_70px] items-center gap-3 border-t border-line py-2.5 text-body-sm">
            <PatternSwatch {...r.swatch} size={24} label={r.name} />
            <span>
              <span className="block font-semibold">{r.name}</span>
              <span className="block text-caption text-ink-muted">{r.note}</span>
            </span>
            <ProgressBar value={r.level} tone={r.low ? 'danger' : 'plum'} />
            <span className={cx('text-right font-semibold tabular-nums', r.low && 'text-danger')}>{r.quantity}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
