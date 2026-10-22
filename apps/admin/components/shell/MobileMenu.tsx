'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { AdminIcon } from '../admin/AdminIcon'

const MENU_ID = 'admin-menu'

/** The full navigation as a left drawer for screens under 860px. Open it with <MenuTrigger>. */
export function MobileMenu({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()

  // Going to another page closes the drawer.
  useEffect(() => {
    ref.current?.close()
  }, [pathname])

  return (
    <dialog
      ref={ref}
      id={MENU_ID}
      aria-label="Menu"
      // A click on the backdrop lands on the dialog element itself (the panel inside fills it).
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
      className="m-0 h-dvh max-h-none w-[min(300px,85vw)] bg-plum-deep p-0 text-on-plum-deep backdrop:bg-ink/50"
    >
      <div className="relative h-full overflow-y-auto">
        <button
          type="button"
          aria-label="Tutup menu"
          onClick={() => ref.current?.close()}
          className="absolute top-2 right-2 z-10 flex size-11 items-center justify-center rounded-sm text-on-plum-deep hover:bg-on-plum-deep/10 focus-visible:outline-on-plum-deep"
        >
          <AdminIcon name="close" size={22} />
        </button>
        {children}
      </div>
    </dialog>
  )
}

/** A button that opens the <MobileMenu> drawer (the top bar's hamburger, the bottom tabs' "Lainnya"). */
export function MenuTrigger({ className, children, label }: { className?: string; children: ReactNode; label?: string }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      className={className}
      onClick={() => (document.getElementById(MENU_ID) as HTMLDialogElement | null)?.showModal()}
    >
      {children}
    </button>
  )
}
