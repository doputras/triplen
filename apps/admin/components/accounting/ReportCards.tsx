import { AdminIcon } from '@/components/admin/AdminIcon'
import { StatusPill } from '@/components/admin/StatusPill'

/** The report shelf. No report is generated yet, so the cards are plain text with a "Segera tersedia" pill, not dead links. */
export function ReportCards({ reports }: { reports: { title: string; text: string }[] }) {
  return (
    <ul className="m-0 grid list-none grid-cols-1 gap-3 p-0 min-[901px]:grid-cols-3">
      {reports.map((r) => (
        <li key={r.title} className="flex flex-col items-start gap-1.5 rounded-md border border-line bg-linen-raised p-[18px]">
          <AdminIcon name="accounting" size={22} className="text-plum" />
          <span className="text-body font-semibold">{r.title}</span>
          <span className="text-body-sm text-ink-muted">{r.text}</span>
          <StatusPill size="sm" className="mt-1">
            Segera tersedia
          </StatusPill>
        </li>
      ))}
    </ul>
  )
}
