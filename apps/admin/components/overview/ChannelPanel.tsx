import { Panel } from '../admin/Panel'
import { SampleDataLabel } from '../admin/SampleDataLabel'
import { CHANNELS, CHANNEL_NOTE } from '@/app/(studio)/sample-data'

export function ChannelPanel() {
  return (
    <Panel title="Penjualan per kanal" action={<SampleDataLabel />} className="flex flex-col">
      <ul className="m-0 flex list-none flex-col gap-3.5 p-0">
        {CHANNELS.map((c) => (
          <li key={c.name} className="flex flex-col gap-1.5">
            <div className="flex justify-between gap-2 text-body-sm">
              <span className="font-semibold">{c.name}</span>
              <span className="text-ink-muted tabular-nums">
                {c.amount} · {c.pct}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-oat" aria-hidden="true">
              <div className={`h-2 rounded-full ${c.bar}`} style={{ width: `${c.pct}%` }} />
            </div>
          </li>
        ))}
      </ul>
      <p className="m-0 mt-auto border-t border-line pt-3 text-body-sm text-ink-muted">{CHANNEL_NOTE}</p>
    </Panel>
  )
}
