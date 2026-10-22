export interface BarSeries {
  name: string
  tone: 'plum' | 'plum-light' | 'success' | 'danger-light'
}

export interface BarChartProps {
  /** One cluster of bars per label; values line up with `series`. `note` sits above the cluster (a ROAS, a total). */
  groups: { label: string; values: number[]; note?: string }[]
  series: BarSeries[]
  /** Top of the bar scale. */
  max: number
  ticks: number[]
  formatTick: (value: number) => string
  /** A line over the bars on its own scale (a running balance). */
  line?: { values: number[]; min: number; max: number; endLabel?: string }
  ariaLabel: string
}

const FILL: Record<BarSeries['tone'], string> = {
  plum: 'fill-plum',
  'plum-light': 'fill-plum/30',
  success: 'fill-success',
  'danger-light': 'fill-danger/45',
}

const W = 680
const H = 240
const LEFT = 44
const RIGHT = 672
const TOP = 20
const BASE = 210
const BAR = 22
const GAP = 2

/** Grouped bars as plain SVG, with optional notes above each group and a line on its own scale. */
export function BarChart({ groups, series, max, ticks, formatTick, line, ariaLabel }: BarChartProps) {
  const slot = (RIGHT - LEFT) / groups.length
  const y = (v: number) => BASE - (v / max) * (BASE - TOP)
  const lineY = (v: number) => 200 - ((v - line!.min) / (line!.max - line!.min)) * 170
  const clusterW = series.length * BAR + (series.length - 1) * GAP
  const center = (i: number) => LEFT + slot * (i + 0.5)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={ariaLabel} style={{ display: 'block' }}>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={LEFT} x2={RIGHT} y1={y(t)} y2={y(t)} className="stroke-line" />
          <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-muted font-sans text-[11px]">
            {formatTick(t)}
          </text>
        </g>
      ))}
      {groups.map((g, i) => (
        <g key={g.label}>
          {g.values.map((v, j) => (
            <rect key={j} x={center(i) - clusterW / 2 + j * (BAR + GAP)} y={y(v)} width={BAR} height={BASE - y(v)} rx={2} className={FILL[series[j].tone]} />
          ))}
          {g.note && (
            <text x={center(i)} y={y(Math.max(...g.values)) - 6} textAnchor="middle" className="fill-ink font-sans text-[10px] font-semibold">
              {g.note}
            </text>
          )}
          <text x={center(i)} y={232} textAnchor="middle" className="fill-ink-muted font-sans text-[11px]">
            {g.label}
          </text>
        </g>
      ))}
      {line && (
        <>
          <polyline
            points={line.values.map((v, i) => `${center(i).toFixed(1)},${lineY(v).toFixed(1)}`).join(' ')}
            fill="none"
            className="stroke-plum"
            strokeWidth={2.2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {line.endLabel && (
            <text x={RIGHT - 12} y={lineY(line.values[line.values.length - 1]) - 10} textAnchor="end" className="fill-plum font-sans text-[11px] font-semibold">
              {line.endLabel}
            </text>
          )}
        </>
      )}
    </svg>
  )
}
