import { LineChart } from '../admin/LineChart'
import { Panel } from '../admin/Panel'
import { SampleDataLabel } from '../admin/SampleDataLabel'
import { REVENUE } from '@/app/(studio)/sample-data'

export function RevenuePanel() {
  return (
    <Panel
      title="Pendapatan harian"
      subtitle={REVENUE.subtitle}
      className="min-[1001px]:col-span-2"
      action={
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-caption text-ink-muted">
          <SampleDataLabel />
          <span className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-4 bg-plum" />
            Oktober
          </span>
          <span className="flex items-center gap-1.5">
            <svg width="16" height="2" aria-hidden="true">
              <line x1="0" y1="1" x2="16" y2="1" className="stroke-line-strong" strokeWidth="1.5" strokeDasharray="3 3" />
            </svg>
            September
          </span>
        </div>
      }
    >
      <LineChart
        series={[{ values: REVENUE.current, area: true }, { values: REVENUE.previous, tone: 'muted' }]}
        yMax={REVENUE.yMax}
        yTicks={REVENUE.yTicks}
        formatTick={(v) => `${v} jt`}
        xLabels={REVENUE.xLabels}
        peak={{ index: REVENUE.peakIndex, label: REVENUE.peakLabel }}
        ariaLabel={REVENUE.ariaLabel}
      />
    </Panel>
  )
}
