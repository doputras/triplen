export interface SparklineProps {
  values: number[]
  /** A second, dashed series drawn behind, on the same scale (this period vs the last). */
  compare?: number[]
  width?: number
  height?: number
  /** Inner top and bottom margin in px. */
  pad?: number
  strokeWidth?: number
  /** Fill the container's width instead of using `width` as pixels. */
  responsive?: boolean
  /** Spoken description. Without it the sparkline is decorative (aria-hidden). */
  label?: string
  className?: string
}

/** A tiny trend line as plain SVG. Scales to the min and max of everything drawn. */
export function Sparkline({ values, compare, width = 72, height = 24, pad = 3, strokeWidth = 1.5, responsive, label, className }: SparklineProps) {
  const all = compare ? [...values, ...compare] : values
  const min = Math.min(...all)
  const range = Math.max(...all) - min || 1
  const points = (series: number[]) =>
    series.map((v, i) => `${((i * width) / (series.length - 1)).toFixed(1)},${(height - pad - ((v - min) / range) * (height - 2 * pad)).toFixed(1)}`).join(' ')
  return (
    <svg
      className={className}
      viewBox={`0 0 ${width} ${height}`}
      {...(responsive ? { width: '100%' } : { width, height })}
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      style={responsive ? { display: 'block' } : undefined}
    >
      {compare && (
        <polyline points={points(compare)} fill="none" className="stroke-line-strong" strokeWidth={strokeWidth} strokeDasharray="3 3" strokeLinejoin="round" strokeLinecap="round" />
      )}
      <polyline points={points(values)} fill="none" className="stroke-plum" strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  )
}
