import Link from 'next/link'
import { paymentLabel } from '@triplen/db/payment-methods'
import { AdminIcon, type AdminIconName } from '../admin/AdminIcon'
import { KpiCard, KpiGrid } from '../admin/KpiCard'
import { ProductThumb } from '../admin/ProductThumb'
import { ProgressBar } from '../admin/ProgressBar'
import { SampleDataLabel } from '../admin/SampleDataLabel'
import { Sparkline } from '../admin/Sparkline'
import { StatusPill } from '../admin/StatusPill'
import { cx } from '../admin/cx'
import { formatDateID, formatIDRShort } from '../admin/format'
import { STATUS_PILL } from '../orders/status'
import { META_TODAY, MOBILE_TILES, TODAY } from '@/app/(studio)/sample-data'
import type { RecentOrder } from '@/app/(studio)/data'

const H2 = 'm-0 mb-2.5 text-[15px] leading-6 font-semibold'

function QuickAction({ href, icon, children, tone }: { href: string; icon: AdminIconName; children: string; tone: string }) {
  return (
    <Link href={href} className={cx('flex min-h-11 flex-col items-center gap-2 rounded-md px-1.5 py-3.5 text-center text-caption font-semibold text-ink no-underline', tone)}>
      <AdminIcon name={icon} size={22} />
      {children}
    </Link>
  )
}

/**
 * Ringkasan as the phone design lays it out (shown under 860px): today's revenue card over the hero band,
 * four tiles, quick actions, the newest orders and the Meta Ads card. Orders and the pack count are real; the rest is sample data.
 */
export function PhoneOverview({ toPack, recent, showMoney }: { toPack: number; recent: RecentOrder[]; showMoney: boolean }) {
  return (
    <div className="flex flex-col gap-6 min-[860px]:hidden">
      <section aria-labelledby="today" className="-mt-16 rounded-md bg-linen-raised p-[18px] shadow-float">
        <div className="flex items-center justify-between gap-2">
          <h2 id="today" className="m-0 text-body-sm font-normal text-ink-muted">
            Pendapatan hari ini
          </h2>
          <StatusPill tone="success" className="tabular-nums">
            {TODAY.delta}
          </StatusPill>
        </div>
        <div className="text-[32px] leading-10 font-semibold tracking-[-0.01em] tabular-nums">{TODAY.value}</div>
        <Sparkline values={TODAY.current} compare={TODAY.previous} width={320} height={60} pad={8} strokeWidth={2} responsive className="mt-1.5" label="Pendapatan hari ini naik dibanding Senin lalu" />
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-caption text-ink-muted">
          <span>{TODAY.line}</span>
          <span>{TODAY.versus}</span>
        </div>
        <SampleDataLabel className="mt-2" />
      </section>

      <KpiGrid cols={4} sample label="Angka bulan ini">
        {MOBILE_TILES.map((t) => (
          <KpiCard key={t.label} size="sm" label={t.label} value={t.value} />
        ))}
      </KpiGrid>

      <section aria-labelledby="quick">
        <h2 id="quick" className={H2}>
          Aksi cepat
        </h2>
        <div className="grid grid-cols-3 gap-2.5">
          <QuickAction href="/pesanan?status=dikemas" icon="products" tone="bg-plum-soft">
            {toPack > 0 ? `Kemas ${toPack} pesanan` : 'Lihat pesanan'}
          </QuickAction>
          <QuickAction href="/leads" icon="chat" tone="bg-gold-soft">
            Balas leads
          </QuickAction>
          {showMoney && (
            <QuickAction href="/keuangan" icon="receipt" tone="bg-oat">
              Foto struk
            </QuickAction>
          )}
        </div>
      </section>

      <section aria-labelledby="recent">
        <div className="mb-1.5 flex items-baseline justify-between">
          <h2 id="recent" className="m-0 text-[15px] leading-6 font-semibold">
            Pesanan terbaru
          </h2>
          <Link href="/pesanan" className="flex min-h-11 items-center text-body-sm font-semibold">
            Semua
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="m-0 rounded-md border border-line bg-linen-raised p-4 text-body-sm text-ink-muted">Belum ada pesanan. Pesanan dari toko muncul di sini.</p>
        ) : (
          <ul className="m-0 list-none rounded-md border border-line bg-linen-raised p-0">
            {recent.map((o, i) => {
              const pill = STATUS_PILL[o.status]
              return (
                <li key={o.id} className={cx(i > 0 && 'border-t border-line')}>
                  <Link href={`/pesanan/${o.number}`} className="flex items-center gap-3 px-3.5 py-3 text-ink no-underline">
                    <ProductThumb image={o.items[0]?.variant?.product.images[0]} width={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{o.contactName}</span>
                      <span className="block truncate text-caption text-ink-muted tabular-nums">
                        {o.number} · {paymentLabel(o.paymentMethod)} · {formatDateID(o.createdAt, 'time')}
                      </span>
                    </span>
                    <span className="flex flex-col items-end gap-0.5">
                      <span className="font-semibold tabular-nums">{formatIDRShort(o.totalIdr, 0)}</span>
                      <StatusPill tone={pill.tone} size="sm" icon={pill.icon}>
                        {pill.label}
                      </StatusPill>
                    </span>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section aria-labelledby="meta">
        <h2 id="meta" className={H2}>
          Meta Ads hari ini
        </h2>
        <div className="flex flex-col gap-2.5 rounded-md border border-line bg-linen-raised p-4">
          <div className="flex justify-between gap-2 text-body-sm">
            <span className="text-ink-muted">Biaya</span>
            <span className="font-semibold tabular-nums">{META_TODAY.spend}</span>
          </div>
          <ProgressBar value={META_TODAY.spendShare} label="Biaya iklan hari ini terhadap budget" />
          <div className="flex justify-between gap-2 text-body-sm">
            <span className="text-ink-muted">Pembelian · ROAS</span>
            <span className="font-semibold tabular-nums">{META_TODAY.results}</span>
          </div>
          <SampleDataLabel className="self-start" />
        </div>
      </section>
    </div>
  )
}
