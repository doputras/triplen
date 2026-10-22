import Link from 'next/link'
import { Button } from '@triplen/ui'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Avatar } from '@/components/admin/Avatar'
import { cx } from '@/components/admin/cx'
import { formatIDRShort } from '@/components/admin/format'
import { StatusPill } from '@/components/admin/StatusPill'
import { waLink } from '@/components/leads/pipeline'
import { NoteBox } from './NoteBox'
import { DOT, SEGMENT_AVATAR, SEGMENT_PILL, type CustomerView } from './segments'

/** The selected customer: who, LTV and orders, what they like, their history and a team note. Under 860px it replaces the list. */
export function CustomerProfile({ customer: c, listHref, className }: { customer: CustomerView; listHref: string; className?: string }) {
  const stats = [
    ['LTV', formatIDRShort(c.ltvIdr, 2)],
    ['Pesanan', String(c.orders)],
    ['Rata-rata', formatIDRShort(c.orders ? Math.round(c.ltvIdr / c.orders) : 0)],
  ]
  return (
    <aside aria-label="Profil pelanggan" className={cx('flex min-w-0 flex-[1_1_340px] flex-col gap-[18px] rounded-md border border-line bg-linen-raised p-[22px]', className)}>
      <Link href={listHref} className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold min-[860px]:hidden">
        <AdminIcon name="arrow-left" size={16} />
        Semua pelanggan
      </Link>
      <div className="flex items-center gap-3.5">
        <Avatar name={c.name} tone={SEGMENT_AVATAR[c.segment]} size={52} />
        <div className="min-w-0 flex-1">
          <h2 className="serif m-0 text-[22px] leading-7 font-[420]">{c.name}</h2>
          <div className="text-ink-muted">{[c.city, `pelanggan sejak ${c.since}`].filter(Boolean).join(' · ')}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <StatusPill tone={SEGMENT_PILL[c.segment]}>{c.segment}</StatusPill>
        {c.tags.map((t) => (
          <StatusPill key={t}>{t}</StatusPill>
        ))}
      </div>
      <dl className="m-0 grid grid-cols-3 gap-2">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-sm bg-linen p-3">
            <dt className="text-caption text-ink-muted">{label}</dt>
            <dd className="m-0 text-[15px] font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {c.preference && (
        <div className="rounded-sm bg-plum-soft p-3.5 text-body-sm">
          <div className="eyebrow mb-1 text-plum">Preferensi</div>
          {c.preference}
        </div>
      )}
      <div>
        <h3 className="eyebrow m-0 mb-2 text-ink-muted">Riwayat</h3>
        {c.timeline.length ? (
          <ol className="m-0 list-none p-0">
            {c.timeline.map((e) => (
              <li key={`${e.when}-${e.text}`} className="flex gap-3 py-2 text-body-sm">
                <span aria-hidden="true" className={cx('mt-1.5 size-2 shrink-0 rounded-full', DOT[e.tone])} />
                <span className="flex-1">{e.text}</span>
                <span className="whitespace-nowrap tabular-nums text-ink-muted">{e.when}</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="m-0 text-body-sm text-ink-muted">Belum ada pesanan.</p>
        )}
      </div>
      <NoteBox key={c.id} initial={c.note} />
      <div className="flex flex-wrap gap-2">
        <Button href={waLink(c.phone)} target="_blank" rel="noopener noreferrer" icon="chat" className="flex-1 basis-36">
          Kirim WhatsApp<span className="sr-only"> (buka di tab baru)</span>
        </Button>
        {/* ponytail: no voucher backend in the studio yet (the store only knows hard-coded codes). Needs a vouchers table + create form. */}
        <Button variant="secondary" disabled className="flex-1 basis-36">
          Buat voucher
          <StatusPill size="sm" tone="plum">
            Segera
          </StatusPill>
        </Button>
      </div>
    </aside>
  )
}
