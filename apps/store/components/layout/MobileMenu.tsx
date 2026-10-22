'use client'

import Link from 'next/link'
import { useRef } from 'react'
import { Icon } from '@triplen/ui'

/** The phone's menu: a native modal dialog (focus trap, Escape and inert page behind come with it). */
export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = () => dialog.current?.close()

  return (
    <>
      <button
        type="button"
        aria-label="Buka menu"
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="flex size-11 items-center justify-center md:hidden"
      >
        <Icon name="menu" size={23} />
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        // Clicks on the backdrop land on the dialog element itself.
        onClick={(e) => e.target === e.currentTarget && close()}
        className="m-0 h-dvh max-h-none w-[min(320px,85vw)] bg-linen-raised p-0 text-ink backdrop:bg-plum-deep/60"
      >
        <div className="flex h-full flex-col px-5 pt-3 pb-8">
          <button type="button" aria-label="Tutup menu" onClick={close} className="-ml-3 flex size-11 items-center justify-center self-start text-ink">
            <Icon name="close" size={22} />
          </button>
          <nav aria-label="Menu utama" className="mt-4 flex flex-col">
            {links.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                onClick={close}
                className="serif flex min-h-14 items-center border-b border-line text-heading-2 font-[420] text-ink no-underline"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </dialog>
    </>
  )
}
