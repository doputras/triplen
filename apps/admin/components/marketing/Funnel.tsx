import { formatNumber } from '@/components/admin/format'

/** 1,9% under 10%, whole percent above: the step-to-step rate shown next to each count. */
const formatRate = (ratio: number) => `${ratio < 0.1 ? (ratio * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : Math.round(ratio * 100)}%`

/** Ad funnel as plum bars that fade down the steps. Bar length is eased (^0.32) so the small steps stay visible. */
export function Funnel({ steps }: { steps: { label: string; count: number }[] }) {
  const first = steps[0].count
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {steps.map((s, i) => (
        <li key={s.label} className="grid grid-cols-[104px_minmax(0,1fr)_92px] items-center gap-x-3 min-[560px]:grid-cols-[150px_minmax(0,1fr)_120px]">
          <span className="text-body-sm font-semibold">{s.label}</span>
          <span aria-hidden="true" className="block h-7 rounded-xs bg-linen">
            <span className="block h-7 rounded-xs bg-plum" style={{ width: `${Math.max(4, Math.round((s.count / first) ** 0.32 * 100))}%`, opacity: 1 - i * 0.14 }} />
          </span>
          <span className="text-right text-body-sm tabular-nums">
            <strong>{formatNumber(s.count)}</strong>
            {i > 0 && <span className="text-ink-muted"> {formatRate(s.count / steps[i - 1].count)}</span>}
          </span>
        </li>
      ))}
    </ol>
  )
}
