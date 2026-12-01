'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { AdminIcon } from '../admin/AdminIcon'

const MENU_ID = 'admin-menu'

/**
 * The full navigation as a left drawer for screens under 860px. Open it with <MenuTrigger>.
 * A native popover: it opens, closes on a tap outside or Esc, without waiting for JavaScript (iPhone Safari).
 */
// ponytail: popover needs iOS/Safari 17+; older browsers show the menu inline at the end of the page.
export function MobileMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const pathname = usePathname()

  // Going to another page closes the drawer.
  useEffect(() => {
    try {
      ref.current?.hidePopover()
    } catch {} // already closed (older Safari throws)
  }, [pathname])

  return (
    <div
      ref={ref}
      id={MENU_ID}
      popover="auto"
      role="dialog"
      aria-label="Menu"
      className="m-0 h-dvh max-h-none w-[min(300px,85vw)] bg-plum-deep p-0 text-on-plum-deep backdrop:bg-ink/50"
    >
      <div className="relative h-full overflow-y-auto">
        <button
          type="button"
          aria-label="Tutup menu"
          popoverTarget={MENU_ID}
          popoverTargetAction="hide"
          className="absolute top-2 right-2 z-10 flex size-11 items-center justify-center rounded-sm text-on-plum-deep hover:bg-on-plum-deep/10 focus-visible:outline-on-plum-deep"
        >
          <AdminIcon name="close" size={22} />
        </button>
        {children}
      </div>
    </div>
  )
}

/** A button that opens the <MobileMenu> drawer (the top bar's hamburger, the bottom tabs' "Lainnya"). */
export function MenuTrigger({ className, children, label }: { className?: string; children: ReactNode; label?: string }) {
  return (
    <button type="button" aria-haspopup="dialog" aria-label={label} popoverTarget={MENU_ID} className={className}>
      {children}
    </button>
  )
}
