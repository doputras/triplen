import { Panel } from '../admin/Panel'
import { SampleDataLabel } from '../admin/SampleDataLabel'
import type { PillTone } from '../admin/StatusPill'
import { FEED } from '@/app/(studio)/sample-data'

const DOT: Record<PillTone, string> = {
  success: 'bg-success',
  plum: 'bg-plum',
  danger: 'bg-danger',
  neutral: 'bg-line-strong',
  warning: 'bg-gold-ink',
  gold: 'bg-gold',
}

export function FeedPanel() {
  return (
    <Panel title="Baru saja" action={<SampleDataLabel />}>
      <ul className="m-0 list-none p-0">
        {FEED.map((f) => (
          <li key={f.text} className="flex gap-3 border-t border-line py-2.5 text-body-sm">
            <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${DOT[f.tone]}`} />
            <span className="flex-1">{f.text}</span>
            <span className="whitespace-nowrap text-ink-muted tabular-nums">{f.time}</span>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
