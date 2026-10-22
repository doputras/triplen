'use client'

import { useEffect, useId, useRef } from 'react'
import { AdminIcon } from '../admin/AdminIcon'

/** Sidebar search: submits to the order list (number, name, WhatsApp). "/" focuses it from anywhere. */
export function NavSearch() {
  const ref = useRef<HTMLInputElement>(null)
  const id = useId()

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = ref.current
      const typing = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))
      // The sidebar exists twice (desktop and drawer); only the visible copy answers.
      if (e.key !== '/' || typing || e.metaKey || e.ctrlKey || e.altKey || !el || el.getClientRects().length === 0) return
      e.preventDefault()
      el.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <form action="/pesanan" role="search" className="relative">
      <label htmlFor={id} className="sr-only">
        Cari pesanan
      </label>
      <AdminIcon name="search" size={16} strokeWidth={1.6} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-on-plum-deep/80" />
      <input
        ref={ref}
        id={id}
        type="search"
        name="q"
        autoComplete="off"
        placeholder="Cari pesanan, pelanggan…"
        className="min-h-11 w-full rounded-sm bg-on-plum-deep/10 pr-9 pl-9 text-body-sm text-on-plum-deep placeholder:text-on-plum-deep/80 focus-visible:outline-on-plum-deep"
      />
      <kbd aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-xs px-1.5 text-[11px] text-on-plum-deep/80 inset-ring-1 inset-ring-on-plum-deep/30">
        /
      </kbd>
    </form>
  )
}
