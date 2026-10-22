import Link from 'next/link'
import type { OrderStatus } from '@triplen/db'
import { Panel } from '../admin/Panel'
import { cx } from '../admin/cx'
import type { PipelineCounts } from '@/app/(studio)/data'

const TILES: { label: string; status: OrderStatus; href: string; hot?: boolean }[] = [
  { label: 'Perlu dikemas', status: 'paid', href: '/pesanan?status=dikemas', hot: true },
  { label: 'Menunggu bayar', status: 'pending_payment', href: '/pesanan?status=menunggu' },
  { label: 'Sudah dikemas', status: 'packed', href: '/pesanan?status=siap' },
  { label: 'Dalam pengiriman', status: 'shipped', href: '/pesanan?status=dikirim' },
]

/** Real order counts per step, each a link into the filtered order list. */
export function PipelinePanel({ counts }: { counts: PipelineCounts }) {
  return (
    <Panel title="Alur pesanan" subtitle="Pesanan yang sedang berjalan">
      <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0">
        {TILES.map((t) => (
          <li key={t.status}>
            <Link
              href={t.href}
              className={cx('block rounded-sm p-3.5 text-ink no-underline transition-colors duration-200 ease-calm', t.hot ? 'bg-plum-soft hover:bg-plum-soft/70' : 'bg-oat hover:bg-oat/70')}
            >
              <span className={cx('block text-[26px] leading-8 font-semibold tabular-nums', t.hot && 'text-plum')}>{counts[t.status] ?? 0}</span>
              <span className="block text-body-sm">{t.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Panel>
  )
}
