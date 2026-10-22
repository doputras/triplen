'use client'

import { useId, useState, type ReactNode } from 'react'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Avatar } from '@/components/admin/Avatar'
import { cx } from '@/components/admin/cx'
import { formatDateID } from '@/components/admin/format'
import { Panel } from '@/components/admin/Panel'
import { StatusPill } from '@/components/admin/StatusPill'
import { Button } from '@triplen/ui'
import { formatAgo, isLate, maskPhone, OWNER_TONE, replyTemplates, SOURCES, STAGES, waitMinutes, waLink, type Lead, type StageKey } from './pipeline'

/**
 * One lead: who, how long it waited, its stage, where it came from, the WhatsApp reply and the activity.
 * Phone layout is one column in the design's order; from 1001px the reply sits in a second column.
 * Stage and message are local state until leads live in the database.
 */
export function LeadDetail({ lead, now, adThumb }: { lead: Lead; now: number; adThumb?: ReactNode }) {
  const replyId = useId()
  const templates = replyTemplates(lead)
  const [stage, setStage] = useState<StageKey>(lead.stage)
  const [tpl, setTpl] = useState(0)
  const [message, setMessage] = useState(templates[0].text)

  const source = SOURCES[lead.source]
  const wait = waitMinutes(lead, now)
  const answers = lead.answers ?? [
    { label: 'Kebutuhan', value: lead.want },
    { label: 'Kota', value: lead.city },
  ]
  const activity = lead.activity ?? [
    { text: `Masuk lewat ${source.filter}`, afterMin: 0, tone: 'plum' as const },
    { text: `Ditugaskan otomatis ke ${lead.owner}`, afterMin: 0, tone: 'muted' as const },
  ]
  const timeStyle = wait >= 1440 ? 'datetime' : 'time'

  return (
    <div className="flex flex-col gap-4">
      <section className="flex items-center gap-3.5">
        <Avatar name={lead.name} tone={OWNER_TONE[lead.owner]} size={52} />
        <div className="min-w-0 flex-1">
          <h1 className="serif m-0 text-heading-2 font-[420]">{lead.name}</h1>
          <div className="text-label tabular-nums text-ink-muted">
            {maskPhone(lead.phone)} · {lead.city}
          </div>
        </div>
      </section>

      {isLate(stage, wait) ? (
        <div className="flex items-center gap-2 rounded-sm bg-gold-soft px-3 py-2.5 text-body-sm font-semibold text-gold-ink">
          <AdminIcon name="clock" size={16} strokeWidth={1.8} />
          Masuk {formatAgo(wait)} lalu, belum dibalas
        </div>
      ) : (
        <p className="m-0 text-body-sm text-ink-muted">Masuk {formatAgo(wait)} lalu</p>
      )}

      <div className="grid items-start gap-4 min-[1001px]:grid-cols-[minmax(0,1fr)_420px] min-[1001px]:grid-rows-[auto_auto_1fr]">
        <fieldset className="m-0 min-w-0 border-0 p-0 min-[1001px]:col-start-1">
          <legend className="eyebrow mb-2 p-0 text-ink-muted">Tahap</legend>
          <div className="-m-1 flex gap-1.5 overflow-x-auto p-1 [scrollbar-width:none]">
            {STAGES.map((s) => (
              <label
                key={s.key}
                className={cx(
                  'relative inline-flex min-h-11 shrink-0 cursor-pointer items-center rounded-sm px-3 text-body-sm font-semibold transition-colors duration-200 ease-calm',
                  'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum',
                  stage === s.key ? 'bg-plum text-on-plum' : 'bg-linen-raised text-ink inset-ring-[1.5px] inset-ring-line hover:bg-linen',
                )}
              >
                <input type="radio" name="tahap" value={s.key} checked={stage === s.key} onChange={() => setStage(s.key)} className="sr-only" />
                {s.short}
              </label>
            ))}
          </div>
        </fieldset>

        <Panel title={lead.source === 'meta' ? 'Dari iklan' : 'Dari chat'} action={<StatusPill size="sm" tone={source.tone}>{source.pill}</StatusPill>} className="min-[1001px]:col-start-1">
          {lead.ad && (
            <div className="flex items-center gap-3">
              {adThumb}
              <div className="text-body-sm">
                <div className="font-semibold">{lead.ad.title}</div>
                <div className="text-ink-muted">{lead.ad.detail}</div>
              </div>
            </div>
          )}
          <dl className={cx('m-0 grid grid-cols-[120px_1fr] gap-x-3 gap-y-2 text-body-sm', lead.ad && 'mt-3.5')}>
            {answers.map((a) => (
              <div key={a.label} className="contents">
                <dt className="text-ink-muted">{a.label}</dt>
                <dd className={cx('m-0', !a.quote && 'font-semibold')}>{a.value}</dd>
              </div>
            ))}
          </dl>
        </Panel>

        <Panel title="Balasan cepat" className="min-[1001px]:col-start-2 min-[1001px]:row-span-3 min-[1001px]:row-start-1">
          <div className="flex flex-col gap-3">
            <div role="group" aria-label="Templat balasan" className="-m-1 flex gap-2 overflow-x-auto p-1 [scrollbar-width:none]">
              {templates.map((t, i) => (
                <button
                  key={t.label}
                  type="button"
                  aria-pressed={tpl === i}
                  onClick={() => {
                    setTpl(i)
                    setMessage(t.text)
                  }}
                  className={cx(
                    'inline-flex min-h-11 shrink-0 items-center rounded-full px-3.5 text-caption font-semibold transition-colors duration-200 ease-calm',
                    tpl === i ? 'bg-plum-soft text-plum inset-ring-[1.5px] inset-ring-plum' : 'bg-oat text-ink hover:bg-line',
                  )}
                >
                  {t.label}
                </button>
              ))}
            </div>
            <label htmlFor={replyId} className="sr-only">
              Pesan WhatsApp
            </label>
            <textarea
              id={replyId}
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full resize-y rounded-sm border-[1.5px] border-line-strong bg-linen-raised px-3.5 py-3 text-label leading-[21px] text-ink transition-[border-color] duration-200 ease-calm hover:border-ink focus-visible:border-plum"
            />
            <Button href={waLink(lead.phone, message)} target="_blank" rel="noopener noreferrer" icon="chat" size="lg" full>
              Kirim di WhatsApp<span className="sr-only"> (buka di tab baru)</span>
            </Button>
            {/* ponytail: no payment backend yet. Needs an order created from this lead plus a Midtrans payment link (QRIS / VA) sent back in the chat. */}
            <Button variant="secondary" full disabled>
              Buat link bayar (QRIS / VA)
              <StatusPill size="sm" tone="plum">
                Segera
              </StatusPill>
            </Button>
          </div>
        </Panel>

        <Panel title="Aktivitas" className="min-[1001px]:col-start-1">
          <ol className="m-0 flex list-none flex-col p-0 text-body-sm">
            {activity.map((a) => (
              <li key={a.text} className="flex gap-3 border-t border-line py-2">
                <span aria-hidden="true" className={cx('mt-1.5 size-2 shrink-0 rounded-full', a.tone === 'plum' ? 'bg-plum' : 'bg-line-strong')} />
                <span className="flex-1">{a.text}</span>
                <span className="tabular-nums text-ink-muted">{formatDateID(lead.receivedAt + a.afterMin * 60_000, timeStyle)}</span>
              </li>
            ))}
          </ol>
        </Panel>
      </div>
    </div>
  )
}
