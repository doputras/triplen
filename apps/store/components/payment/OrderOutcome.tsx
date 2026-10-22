import type { ReactNode } from 'react'
import { paymentLabel } from '@triplen/db/payment-methods'
import { Button, Icon, Logo, formatIDR } from '@triplen/ui'
import { ItemList } from '@/components/checkout/OrderSummary'
import { displayWhatsapp, orderLines } from '@/components/checkout/summary'
import { AlertIcon, ClockIcon } from '@/components/checkout/icons'
import type { OrderView } from '@/lib/orders'
import { ChangeMethod } from './ChangeMethod'
import { stamp, when } from './format'
import { whatsappLink } from './whatsapp'

const GUTTER = 'px-[clamp(16px,4vw,32px)]'
const CARD = 'rounded-md border border-line bg-linen-raised p-5'

// ---- Paid ---------------------------------------------------------------------------------------

const STAGES = ['Dibayar', 'Dikemas', 'Dikirim', 'Tiba']
// Index of the stage the order is at; a stage before it is done, 4 means everything is.
const STAGE_OF: Record<string, number> = { paid: 1, packed: 2, shipped: 3, delivered: 4 }

/** The success screen: paid, packed, shipped or delivered. */
export function PaidOutcome({ view }: { view: OrderView }) {
  const { order, items } = view
  const at = STAGE_OF[order.status] ?? 1
  const first = order.contactName.trim().split(/\s+/)[0]
  const chat = whatsappLink(`Halo TripleN, saya mau tanya pesanan ${order.number}.`)

  return (
    <main>
      <section className="bg-plum-deep text-on-plum-deep [&_:focus-visible]:outline-on-plum-deep">
        <div className={`relative mx-auto flex max-w-page flex-col items-center gap-3.5 pt-11 pb-[76px] text-center ${GUTTER}`}>
          <Icon name="sparkle" size={16} className="absolute top-[52px] left-[12%] text-gold" />
          <Icon name="sparkle" size={12} className="absolute top-24 right-[14%] text-gold" />
          <Logo variant="mark" ink="cream" height={56} alt="" />
          <p className="eyebrow m-0 mt-1.5">Pembayaran diterima</p>
          <h1 className="serif m-0 text-[clamp(34px,6vw,44px)] leading-[1.1] font-[360]">
            Terima kasih, <em>{first}.</em>
          </h1>
          <p className="m-0 max-w-[30em]">Setmu sedang kami lipat dan bungkus. Kami hubungi kamu lewat WhatsApp bila ada kabar soal pengiriman.</p>
        </div>
      </section>

      <div className={`relative mx-auto -mt-12 grid max-w-page items-start gap-x-[clamp(28px,4vw,56px)] gap-y-6 pb-[clamp(48px,6vw,80px)] lg:grid-cols-[minmax(0,1fr)_380px] ${GUTTER}`}>
        <section
          aria-label="Pesanan"
          className="mx-auto w-full max-w-[560px] rounded-md bg-linen-raised p-[22px] shadow-[inset_0_0_0_5px_var(--color-linen-raised),inset_0_0_0_6px_var(--color-gold),var(--shadow-float)] lg:mx-0 lg:max-w-none"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="eyebrow text-ink-muted">No. pesanan</span>
            <span className="font-semibold tabular-nums">{order.number}</span>
          </div>
          <ol className="relative m-0 mt-5 flex list-none justify-between p-0">
            <li aria-hidden="true" className="absolute inset-x-8 top-[13px] h-0.5 bg-line" />
            <li aria-hidden="true" className="absolute top-[13px] left-8 h-0.5 bg-plum" style={{ width: `calc((100% - 64px) * ${Math.min(at, 3)} / 3)` }} />
            {STAGES.map((label, i) => {
              const done = i < at
              const current = i === at
              return (
                <li
                  key={label}
                  aria-current={current ? 'step' : undefined}
                  className={`relative flex w-16 flex-col items-center gap-1.5 text-center text-caption ${done || current ? 'font-semibold' : 'text-ink-muted'} ${current ? 'text-plum' : ''}`}
                >
                  <span
                    className={`flex size-7 items-center justify-center rounded-full ${
                      done ? 'bg-plum text-on-plum' : current ? 'bg-plum-soft shadow-[inset_0_0_0_2px_var(--color-plum)]' : 'bg-linen-raised shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]'
                    }`}
                  >
                    {done ? <Icon name="check" size={14} strokeWidth={2.4} /> : current ? <span className="size-2 rounded-full bg-plum" /> : null}
                  </span>
                  {label}
                  {done && <span className="sr-only"> (selesai)</span>}
                </li>
              )
            })}
          </ol>
          <dl className="m-0 mt-5 flex flex-col gap-2 border-t border-dashed border-line pt-4 text-label">
            <Row label="Dibayar dengan" value={paymentLabel(order.paymentMethod)} />
            {order.paidAt && <Row label="Waktu" value={stamp(order.paidAt)} />}
            <Row label="Pengiriman" value={order.courierService} />
            {order.trackingNumber && <Row label="Nomor resi" value={order.trackingNumber} />}
            <div className="mt-1 flex items-baseline justify-between gap-3">
              <dt className="font-semibold">Total</dt>
              <dd className="m-0 text-[18px] font-semibold tabular-nums">{formatIDR(order.totalIdr)}</dd>
            </div>
          </dl>
        </section>

        <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 lg:mx-0 lg:max-w-none">
          <section aria-label="Isi pesanan" className={CARD}>
            <ItemList lines={orderLines(items)} />
          </section>
          <section aria-label="Alamat pengiriman" className={`${CARD} text-label`}>
            <h2 className="serif m-0 mb-2 text-[20px] leading-[26px] font-[420]">Dikirim ke</h2>
            <p className="m-0 font-semibold">{order.contactName}</p>
            <p className="m-0 text-ink-muted">{displayWhatsapp(order.whatsapp)}</p>
            <p className="m-0 mt-1">
              {order.addressLine}, {order.district}
            </p>
            <p className="m-0">
              {order.city}, {order.province} {order.postalCode}
            </p>
            {order.addressNote && <p className="m-0 mt-1 text-ink-muted">Catatan: {order.addressNote}</p>}
          </section>
          <div className="flex flex-col gap-3">
            {chat && (
              <Button href={chat} target="_blank" rel="noopener noreferrer" size="lg" full icon="chat">
                Pantau lewat WhatsApp
              </Button>
            )}
            <Button href="/" variant="quiet" full>
              Kembali ke beranda
            </Button>
          </div>
        </div>
      </div>
    </main>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="m-0 text-right tabular-nums">{value}</dd>
    </div>
  )
}

// ---- Everything that isn't paid -------------------------------------------------------------------

function Problem({ icon, tone, eyebrow, bold, italic, children, actions }: { icon: ReactNode; tone: 'danger' | 'calm'; eyebrow: string; bold: string; italic: string; children: ReactNode; actions: ReactNode }) {
  return (
    <main className={`mx-auto flex w-full max-w-[560px] flex-col items-center gap-3.5 pt-[clamp(40px,8vw,72px)] pb-[clamp(48px,6vw,80px)] text-center ${GUTTER}`}>
      <span className={`flex size-16 items-center justify-center rounded-full ${tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-oat text-ink-muted'}`}>{icon}</span>
      <p className={`eyebrow m-0 ${tone === 'danger' ? 'text-danger' : 'text-ink-muted'}`}>{eyebrow}</p>
      <h1 className="serif m-0 text-[clamp(30px,5vw,36px)] leading-[1.18] font-[380]">
        {bold} <em>{italic}</em>
      </h1>
      <p className="m-0 max-w-[30em] text-ink-muted">{children}</p>
      <div className="mt-3.5 flex w-full flex-col gap-3">{actions}</div>
    </main>
  )
}

const WHY: Record<string, string> = {
  deny: 'Pembayaran ditolak oleh bank atau penyedia pembayaran.',
  failure: 'Pembayaran tidak bisa kami proses saat ini.',
}

type ProblemProps = { view: OrderView; token: string; now: Date; windows: Record<string, number> }

/** failed, expired, refunded. Failed while the order is still held is the "coba lagi" screen. */
export function ProblemOutcome({ view, token, now, windows }: ProblemProps) {
  const { order, payment, phase, canChangeMethod } = view
  const chat = whatsappLink(`Halo TripleN, saya mau tanya pesanan ${order.number}.`)
  const ask = chat && (
    <Button href={chat} target="_blank" rel="noopener noreferrer" variant="quiet" full icon="chat">
      Tanya kami di WhatsApp
    </Button>
  )
  const shop = (
    <Button href="/koleksi" size="lg" full>
      Lihat koleksi
    </Button>
  )

  if (phase === 'failed' && order.status === 'pending_payment') {
    return (
      <Problem
        tone="danger"
        icon={<AlertIcon size={28} />}
        eyebrow="Pembayaran belum berhasil"
        bold="Tidak apa-apa,"
        italic="coba lagi."
        actions={
          <>
            {canChangeMethod ? <ChangeMethod number={order.number} token={token} windows={windows} mode="retry" /> : shop}
            {ask}
          </>
        }
      >
        {(payment && WHY[payment.status]) ?? 'Pembayaran tidak berhasil.'} Belum ada pembayaran yang masuk ke pesanan ini.
        {order.paymentExpiresAt && ` Pesanan ${order.number} masih kami simpan sampai ${when(order.paymentExpiresAt, now)}.`}
      </Problem>
    )
  }
  if (phase === 'failed') {
    return (
      <Problem
        tone="calm"
        icon={<AlertIcon size={28} />}
        eyebrow="Pesanan dibatalkan"
        bold="Pesanan"
        italic="dibatalkan."
        actions={
          <>
            {shop}
            {ask}
          </>
        }
      >
        Pesanan {order.number} tidak dilanjutkan dan stoknya sudah kami lepas. Kalau kamu sudah terlanjur membayar, kabari kami di WhatsApp: kami cek dan bantu.
      </Problem>
    )
  }
  if (phase === 'refunded') {
    return (
      <Problem
        tone="calm"
        icon={<Icon name="return" size={28} />}
        eyebrow="Dana dikembalikan"
        bold="Pesanan"
        italic="dikembalikan."
        actions={
          <>
            {shop}
            {ask}
          </>
        }
      >
        Dana pesanan {order.number} ({formatIDR(order.totalIdr)}) sudah kami kembalikan lewat {paymentLabel(order.paymentMethod)}. Lama masuknya ke rekening atau e-wallet tergantung bank atau penyedia pembayaranmu.
      </Problem>
    )
  }
  return (
    <Problem
      tone="calm"
      icon={<ClockIcon size={28} />}
      eyebrow="Waktu bayar habis"
      bold="Waktu bayar"
      italic="sudah habis."
      actions={
        <>
          {shop}
          {ask}
        </>
      }
    >
      Pesanan {order.number} kami tutup karena pembayaran belum masuk sebelum {order.paymentExpiresAt ? stamp(order.paymentExpiresAt) : 'batas waktunya'}, dan stoknya kami lepas supaya bisa dipesan lagi. Kalau kamu sudah
      terlanjur membayar, kabari kami di WhatsApp: kami cek dan bantu.
    </Problem>
  )
}
