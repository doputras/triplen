'use client'

import Image from 'next/image'
import { useId, useState } from 'react'
import { Icon, formatIDR } from '@triplen/ui'
import type { SummaryLine } from './OrderSummary'

/** The designs' phone-only strip: "Lihat ringkasan · 2 barang" and the live total, opening to the item list. */
export function SummaryToggle({ lines, count, totalIdr }: { lines: SummaryLine[]; count: number; totalIdr: number }) {
  const [open, setOpen] = useState(false)
  const panel = useId()
  return (
    <div className="-mx-[clamp(16px,4vw,32px)] bg-oat lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panel}
        onClick={() => setOpen(!open)}
        className="flex h-14 w-full items-center justify-between gap-3 px-[clamp(16px,4vw,32px)] text-label font-semibold text-ink"
      >
        <span className="flex items-center gap-2.5">
          <Icon name="bag" size={20} />
          {open ? 'Sembunyikan ringkasan' : `Lihat ringkasan · ${count} barang`}
        </span>
        <span className="tabular-nums">{formatIDR(totalIdr)}</span>
      </button>
      <ul id={panel} hidden={!open} className="m-0 flex list-none flex-col gap-2.5 p-0 px-[clamp(16px,4vw,32px)] pb-4 text-label">
        {lines.map((l) => (
          <li key={l.key} className="flex items-center gap-3">
            <span className="relative block h-[55px] w-11 shrink-0 overflow-hidden rounded-sm bg-linen">
              {l.image && <Image src={l.image} alt="" fill sizes="44px" className="object-cover" style={{ objectPosition: '50% 10%' }} />}
            </span>
            <span className="flex-1">
              {l.name} · {l.meta}
            </span>
            <span className="tabular-nums">{formatIDR(l.priceIdr)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
