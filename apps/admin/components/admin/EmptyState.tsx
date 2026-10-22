import type { ReactNode } from 'react'
import { AdminIcon, type AdminIconName } from './AdminIcon'

/** What a table or list says when there is nothing in it yet. Calm, one sentence of why, one next step. */
export function EmptyState({ icon = 'receipt', title, children, action }: { icon?: AdminIconName; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="flex size-11 items-center justify-center rounded-full bg-oat text-ink-muted">
        <AdminIcon name={icon} size={22} />
      </span>
      <p className="m-0 text-[15px] leading-6 font-semibold">{title}</p>
      {children && <p className="m-0 max-w-sm text-body-sm text-ink-muted">{children}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}
