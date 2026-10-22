import type { ReactNode } from 'react'
import { Icon } from '@triplen/ui'

/** Native disclosure. A shared `name` makes the browser keep one section open at a time. */
export function Accordion({ title, id, open, children }: { title: string; id?: string; open?: boolean; children: ReactNode }) {
  return (
    <details id={id} name="info-set" open={open} className="group scroll-mt-24 border-t border-line">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-xs text-body font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <Icon name="plus" size={20} className="transition-transform duration-200 ease-calm group-open:rotate-45" />
      </summary>
      <div className="pb-5 text-label text-ink">{children}</div>
    </details>
  )
}
