export interface LineSeries {
  values: number[]
  /** plum: the main series. muted: the comparison, drawn dashed. */
  tone?: 'plum' | 'muted'
  /** Soft plum fill under the line. */
  area?: boolean
}

export interface LineChartProps {
  /** All series have the same number of points. */
  series: LineSeries[]
  /** Top of the y axis (a "nice" number above the largest value). */
  yMax: number
  yTicks: number[]
  /** Axis labels, e.g. (v) => `${v} jt`. */
  formatTick: (value: number) => string
  /** Labels along the bottom: the point index and its text. */
  xLabels: { index: number; text: string }[]
  /** Circle and caption on one point of the first series. */
  peak?: { index: number; label: string }
  /** The chart is an image to screen readers: say what it shows. */
  ariaLabel: string
}

// One fixed drawing space (680 x 240) that scales with the container, as in the design.
const W = 680
const H = 240
const LEFT = 40
const RIGHT = 672
const TOP = 20
const BASE = 210

/** Daily-style line chart as plain SVG: a grid, up to two lines, an optional area and one annotated peak. */
export function LineChart({ series, yMax, yTicks, formatTick, xLabels, peak, ariaLabel }: LineChartProps) {
  const n = series[0].values.length
  const x = (i: number) => LEFT + (i * (RIGHT - LEFT)) / (n - 1)
  const y = (v: number) => BASE - (v / yMax) * (BASE - TOP)
  const points = (values: number[]) => values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
  const main = series[0]
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={ariaLabel} style={{ display: 'block' }}>
      {yTicks.map((t) => (
        <g key={t}>
          <line x1={LEFT} x2={RIGHT} y1={y(t)} y2={y(t)} className="stroke-line" strokeWidth={1} />
          <text x={LEFT - 8} y={y(t) + 4} textAnchor="end" className="fill-ink-muted font-sans text-[11px]">
            {formatTick(t)}
          </text>
        </g>
      ))}
      {[...series].reverse().map((s, i) => {
        const muted = s.tone === 'muted'
        return (
          <g key={i}>
            {s.area && <path d={`M${x(0)},${BASE} L${points(s.values).replaceAll(' ', ' L')} L${x(n - 1)},${BASE} Z`} className="fill-plum/8" />}
            <polyline
              points={points(s.values)}
              fill="none"
              className={muted ? 'stroke-line-strong' : 'stroke-plum'}
              strokeWidth={muted ? 1.5 : 2.2}
              strokeDasharray={muted ? '4 4' : undefined}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>
        )
      })}
      {peak && (
        <>
          <circle cx={x(peak.index)} cy={y(main.values[peak.index])} r={4.5} className="fill-linen-raised stroke-plum" strokeWidth={2} />
          <text x={x(peak.index)} y={y(main.values[peak.index]) - 12} textAnchor="middle" className="fill-ink font-sans text-[11px] font-semibold">
            {peak.label}
          </text>
        </>
      )}
      {xLabels.map((l) => (
        <text key={l.index} x={x(l.index)} y={232} textAnchor="middle" className="fill-ink-muted font-sans text-[11px]">
          {l.text}
        </text>
      ))}
    </svg>
  )
}
