'use client'

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '@/components/admin/cx'

export interface AccountingTab {
  key: string
  label: string
  /** Rendered on the server and passed down; this file only decides which panel is visible. */
  panel: ReactNode
}

/** Segmented tabs (Jurnal umum, Neraca saldo, Laporan) with arrow-key movement. The tab lives in local state, as in the design. */
export function AccountingTabs({ label, tabs }: { label: string; tabs: AccountingTab[] }) {
  const [active, setActive] = useState(tabs[0].key)
  const id = useId()
  const refs = useRef<(HTMLButtonElement | null)[]>([])

  const onKeyDown = (e: KeyboardEvent, i: number) => {
    const n = tabs.length
    const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key]
    if (next === undefined) return
    e.preventDefault()
    setActive(tabs[next].key)
    refs.current[next]?.focus()
  }

  return (
    <div className="flex flex-col gap-3.5">
      <div role="tablist" aria-label={label} className="flex flex-wrap gap-1 self-start rounded-sm bg-oat p-1">
        {tabs.map((t, i) => {
          const selected = t.key === active
          return (
            <button
              key={t.key}
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="tab"
              id={`${id}-tab-${t.key}`}
              aria-selected={selected}
              aria-controls={`${id}-panel-${t.key}`}
              tabIndex={selected ? 0 : -1}
              onClick={() => setActive(t.key)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cx(
                "relative h-9 rounded-sm border-0 px-3.5 text-body-sm font-semibold transition-colors duration-200 ease-calm after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
                selected ? 'bg-linen-raised text-ink inset-ring-1 inset-ring-line' : 'bg-transparent text-ink-muted hover:text-ink',
              )}
            >
              {t.label}
            </button>
          )
        })}
      </div>
      {tabs.map((t) => (
        <div key={t.key} role="tabpanel" id={`${id}-panel-${t.key}`} aria-labelledby={`${id}-tab-${t.key}`} hidden={t.key !== active}>
          {t.panel}
        </div>
      ))}
    </div>
  )
}
