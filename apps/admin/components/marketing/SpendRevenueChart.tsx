export interface WeekSpend {
  label: string
  /** Rp juta. */
  spend: number
  revenue: number
}

const BASE = 170
const HEIGHT = 150
const MAX = 18

/**
 * Weekly ad spend next to the revenue it brought in, with the ROAS above each pair. Plain SVG drawn at 300x200
 * so the 11px labels stay readable in a one-third-width card (the shared BarChart is 680 wide and would shrink them).
 */
export function SpendRevenueChart({ weeks, ariaLabel }: { weeks: WeekSpend[]; ariaLabel: string }) {
  const h = (v: number) => (v / MAX) * HEIGHT
  return (
    <svg viewBox="0 0 300 200" width="100%" role="img" aria-label={ariaLabel} style={{ display: 'block' }}>
      <line x1={0} x2={300} y1={BASE} y2={BASE} className="stroke-line" />
      {weeks.map((w, i) => {
        const x = 30 + i * 92
        return (
          <g key={w.label}>
            <rect x={x} y={BASE - h(w.spend)} width={22} height={h(w.spend)} rx={2} className="fill-plum/30" />
            <rect x={x + 26} y={BASE - h(w.revenue)} width={22} height={h(w.revenue)} rx={2} className="fill-plum" />
            <text x={x + 24} y={188} textAnchor="middle" className="fill-ink-muted font-sans text-[11px]">
              {w.label}
            </text>
            <text x={x + 37} y={BASE - h(w.revenue) - 6} textAnchor="middle" className="fill-ink font-sans text-[10px] font-semibold">
              {(w.revenue / w.spend).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}×
            </text>
          </g>
        )
      })}
    </svg>
  )
}
