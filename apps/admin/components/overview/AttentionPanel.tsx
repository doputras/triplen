import Link from 'next/link'
import { AdminIcon } from '../admin/AdminIcon'
import { Panel } from '../admin/Panel'
import { SampleDataLabel } from '../admin/SampleDataLabel'
import { ATTENTION } from '@/app/(studio)/sample-data'

const TONE = { danger: 'bg-danger-soft text-danger', warning: 'bg-gold-soft text-gold-ink', info: 'bg-success-soft text-success' } as const

export function AttentionPanel() {
  return (
    <Panel title="Perlu perhatianmu" action={<SampleDataLabel />}>
      <ul className="m-0 flex list-none flex-col p-0">
        {ATTENTION.map((a) => (
          <li key={a.strong} className="border-t border-line">
            <Link href={a.href} className="flex gap-3 py-3 text-ink no-underline hover:text-plum">
              <span className={`flex size-8 shrink-0 items-center justify-center rounded-sm ${TONE[a.tone]}`}>
                <AdminIcon name={a.icon} size={16} strokeWidth={1.6} />
              </span>
              <span className="text-body-sm">
                <strong>{a.strong}</strong> {a.rest}
                {a.action && <span className="font-semibold text-plum"> {a.action}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
