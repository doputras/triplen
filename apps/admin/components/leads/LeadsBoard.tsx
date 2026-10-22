'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Avatar } from '@/components/admin/Avatar'
import { cx } from '@/components/admin/cx'
import { formatIDRShort } from '@/components/admin/format'
import { StatusPill } from '@/components/admin/StatusPill'
import { formatAgo, isLate, OWNER_TONE, OWNERS, SOURCES, STAGES, waitMinutes, type Lead, type OwnerName, type SourceKey, type StageKey } from './pipeline'

type Base = Record<StageKey, { count: number; valueIdr: number }>
type Moved = { id: string; dir: 'prev' | 'next'; text: string }

const CHIP =
  "relative inline-flex h-[34px] items-center rounded-sm px-3 text-body-sm font-semibold transition-colors duration-200 ease-calm after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']"
const MOVE = 'relative z-10 inline-flex min-h-11 items-center justify-center gap-1 rounded-sm px-2 text-center text-caption font-semibold transition-colors duration-200 ease-calm'

/**
 * The kanban: five stage columns, source and owner filters. Moving a lead is two buttons on its card (back, forward),
 * so it works from the keyboard and on a phone. State is local until leads live in the database.
 */
export function LeadsBoard({ leads, now, base }: { leads: Lead[]; now: number; base: Base }) {
  const [stageOf, setStageOf] = useState<Record<string, StageKey>>(() => Object.fromEntries(leads.map((l) => [l.id, l.stage])))
  const [source, setSource] = useState<SourceKey | 'all'>('all')
  const [owner, setOwner] = useState<OwnerName | 'all'>('all')
  const [moved, setMoved] = useState<Moved | null>(null)

  // The card changes columns and remounts: put the keyboard focus back on it.
  useEffect(() => {
    if (!moved) return
    const [a, b] = moved.dir === 'next' ? ['next', 'prev'] : ['prev', 'next']
    const target = document.getElementById(`move-${moved.id}-${a}`) ?? document.getElementById(`move-${moved.id}-${b}`) ?? document.getElementById(`lead-${moved.id}`)
    target?.focus()
  }, [moved])

  const filtered = source !== 'all' || owner !== 'all'
  const shown = leads.filter((l) => (source === 'all' || l.source === source) && (owner === 'all' || l.owner === owner))

  const move = (lead: Lead, to: StageKey, dir: Moved['dir']) => {
    setStageOf((s) => ({ ...s, [lead.id]: to }))
    setMoved({ id: lead.id, dir, text: `${lead.name} dipindah ke ${STAGES.find((s) => s.key === to)?.short}` })
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <span id="leads-source" className="mr-1 text-body-sm text-ink-muted">
          Sumber
        </span>
        <div role="group" aria-labelledby="leads-source" className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={source === 'all'} onClick={() => setSource('all')} className={cx(CHIP, source === 'all' ? 'bg-plum text-on-plum' : 'text-ink inset-ring-[1.5px] inset-ring-line hover:bg-linen')}>
            Semua
          </button>
          {(Object.keys(SOURCES) as SourceKey[]).map((key) => (
            <button
              key={key}
              type="button"
              aria-pressed={source === key}
              onClick={() => setSource(key)}
              className={cx(CHIP, source === key ? 'bg-plum text-on-plum' : 'text-ink inset-ring-[1.5px] inset-ring-line hover:bg-linen')}
            >
              {SOURCES[key].filter}
            </button>
          ))}
        </div>
        <label className="ml-auto flex items-center gap-2 text-body-sm font-semibold">
          Penanggung jawab
          <select
            value={owner}
            onChange={(e) => setOwner(e.target.value as OwnerName | 'all')}
            className="min-h-11 rounded-sm border-[1.5px] border-line-strong bg-linen-raised px-2.5 text-body-sm font-semibold text-ink transition-[border-color] duration-200 ease-calm hover:border-ink focus-visible:border-plum"
          >
            <option value="all">Semua</option>
            {OWNERS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </label>
      </div>

      <p role="status" className="sr-only">
        {moved?.text}
      </p>

      <div className="overflow-x-auto pb-2" role="region" aria-label="Papan leads" tabIndex={0}>
        <div className="grid min-w-[1120px] grid-cols-[repeat(5,minmax(220px,1fr))] gap-3">
          {STAGES.map((stage, i) => {
            const cards = shown.filter((l) => stageOf[l.id] === stage.key)
            const count = (filtered ? 0 : base[stage.key].count) + cards.length
            const value = (filtered ? 0 : base[stage.key].valueIdr) + cards.reduce((n, l) => n + (l.valueIdr ?? 0), 0)
            const prev = STAGES[i - 1]
            const next = STAGES[i + 1]
            return (
              <section key={stage.key} aria-label={stage.label} className="flex min-h-[560px] flex-col gap-2.5 rounded-md bg-oat p-3 min-[860px]:min-h-[720px]">
                <div className="flex items-center justify-between px-1 pt-0.5 pb-1">
                  <h2 className="m-0 text-body-sm font-bold">{stage.label}</h2>
                  <span className="text-caption font-semibold tabular-nums text-ink-muted">
                    {count} · {value ? formatIDRShort(value) : '—'}
                  </span>
                </div>
                {cards.length === 0 ? (
                  <p className="m-0 px-1 text-body-sm text-ink-muted">Tidak ada lead di tahap ini.</p>
                ) : (
                  <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
                    {cards.map((lead) => {
                      const wait = waitMinutes(lead, now)
                      return (
                        <li key={lead.id} className="relative flex flex-col gap-2 rounded-sm border border-line bg-linen-raised p-3.5 transition-shadow duration-200 ease-calm hover:shadow-lift">
                          <div className="flex justify-between gap-2">
                            <Link id={`lead-${lead.id}`} href={`/leads/${lead.id}`} className="font-semibold text-ink no-underline after:absolute after:inset-0 after:content-['']">
                              {lead.name}
                            </Link>
                            <span className="text-caption whitespace-nowrap tabular-nums text-ink-muted">{formatAgo(wait)}</span>
                          </div>
                          <p className="m-0 text-body-sm">{lead.want}</p>
                          <div className="flex items-center justify-between gap-2">
                            <StatusPill size="sm" tone={SOURCES[lead.source].tone}>
                              {SOURCES[lead.source].pill}
                            </StatusPill>
                            <span title={`Penanggung jawab: ${lead.owner}`}>
                              <Avatar name={lead.owner} tone={OWNER_TONE[lead.owner]} size={24} />
                              <span className="sr-only">Penanggung jawab: {lead.owner}</span>
                            </span>
                          </div>
                          {isLate(stage.key, wait) && (
                            <StatusPill tone="warning" icon="clock" className="w-full">
                              {formatAgo(wait)} belum dibalas
                            </StatusPill>
                          )}
                          <div className="flex gap-2">
                            {prev && (
                              <button
                                id={`move-${lead.id}-prev`}
                                type="button"
                                title={`Pindahkan ke ${prev.short}`}
                                aria-label={`Pindahkan ${lead.name} ke ${prev.short}`}
                                onClick={() => move(lead, prev.key, 'prev')}
                                className={cx(MOVE, 'w-11 shrink-0 text-ink inset-ring-[1.5px] inset-ring-line hover:bg-linen')}
                              >
                                <AdminIcon name="arrow-left" size={16} />
                              </button>
                            )}
                            {next && (
                              <button
                                id={`move-${lead.id}-next`}
                                type="button"
                                aria-label={`Pindahkan ${lead.name} ke ${next.short}`}
                                onClick={() => move(lead, next.key, 'next')}
                                className={cx(MOVE, 'flex-1 text-plum inset-ring-[1.5px] inset-ring-plum hover:bg-plum-soft')}
                              >
                                {next.short}
                                <AdminIcon name="arrow-left" size={16} className="rotate-180" />
                              </button>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </section>
            )
          })}
        </div>
      </div>
    </>
  )
}
