'use client'

import { useState } from 'react'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { cx } from '@/components/admin/cx'
import { ProgressBar } from '@/components/admin/ProgressBar'

export interface CloseStep {
  title: string
  text: string
  done: boolean
}

/**
 * Month-end close checklist. The last step (lock the period) stays disabled until the others are ticked,
 * and un-ticking an earlier step releases it again.
 * ponytail: ticks are local state and reset on reload. Persist them per period (a period_closes table) once closing is real,
 * and let "Kunci periode" actually refuse new postings for that month.
 */
export function CloseChecklist({ month, steps }: { month: string; steps: CloseStep[] }) {
  const [done, setDone] = useState(() => steps.map((s) => s.done))
  const last = steps.length - 1
  const count = done.filter(Boolean).length
  const toggle = (i: number) =>
    setDone((prev) => {
      const next = [...prev]
      next[i] = !next[i]
      if (i !== last && !next[i]) next[last] = false
      return next
    })

  return (
    <section aria-labelledby="tutup-buku" className="rounded-md border border-line bg-linen-raised p-5">
      <h2 id="tutup-buku" className="serif m-0 mb-1 text-[20px] leading-[26px] font-[420]">
        Tutup buku {month}
      </h2>
      <div className="mb-3 text-body-sm text-ink-muted" aria-live="polite">
        {count} dari {steps.length} langkah selesai
      </div>
      <ProgressBar value={count / steps.length} label="Kemajuan tutup buku" className="mb-3.5" />
      <ul className="m-0 flex list-none flex-col p-0">
        {steps.map((s, i) => {
          const locked = i === last && !done.slice(0, last).every(Boolean)
          return (
            <li key={s.title} className="border-t border-line">
              <label
                className={cx(
                  'flex items-start gap-3 py-2.5 text-body-sm has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum',
                  locked ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
                )}
              >
                <input type="checkbox" className="sr-only" checked={done[i]} disabled={locked} onChange={() => toggle(i)} />
                <span
                  aria-hidden="true"
                  className={cx(
                    'mt-px flex size-5 flex-none items-center justify-center rounded-sm',
                    done[i] ? 'bg-plum text-on-plum' : 'inset-ring-[1.5px] inset-ring-line-strong',
                  )}
                >
                  {done[i] && <AdminIcon name="check" size={12} strokeWidth={2.6} />}
                </span>
                <span className="flex-1">
                  <span className="block font-semibold">{s.title}</span>
                  <span className="block text-ink-muted">{s.text}</span>
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
