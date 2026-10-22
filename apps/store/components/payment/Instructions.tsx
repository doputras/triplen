'use client'

import { useId, useState, type KeyboardEvent } from 'react'
import { Steps } from './Steps'

export type Tab = { id: string; label: string; steps: string[] }

/** "Cara bayar" by channel (m-banking, internet banking, ATM). Arrow keys move between the tabs. */
export function Instructions({ tabs }: { tabs: Tab[] }) {
  const base = useId()
  const [active, setActive] = useState(tabs[0].id)

  function onKey(e: KeyboardEvent, i: number) {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = tabs[(i + step + tabs.length) % tabs.length]
    setActive(next.id)
    document.getElementById(`${base}-${next.id}`)?.focus()
  }

  const current = tabs.find((t) => t.id === active) ?? tabs[0]
  return (
    <div>
      <div role="tablist" aria-label="Saluran pembayaran" className="flex gap-1 rounded-sm bg-oat p-1">
        {tabs.map((t, i) => (
          <button
            key={t.id}
            id={`${base}-${t.id}`}
            type="button"
            role="tab"
            aria-selected={t.id === current.id}
            aria-controls={`${base}-panel`}
            tabIndex={t.id === current.id ? 0 : -1}
            onClick={() => setActive(t.id)}
            onKeyDown={(e) => onKey(e, i)}
            className={`min-h-11 flex-1 rounded-sm px-2 text-body-sm font-semibold transition-colors duration-200 ease-calm ${
              t.id === current.id ? 'bg-linen-raised text-ink shadow-lift' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-${current.id}`} className="mt-4">
        <Steps steps={current.steps} divided />
      </div>
    </div>
  )
}
