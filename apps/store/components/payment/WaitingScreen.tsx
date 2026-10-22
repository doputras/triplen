import type { ReactNode } from 'react'
import { paymentLabel } from '@triplen/db/payment-methods'
import { Button, Icon, formatIDR } from '@triplen/ui'
import { OrderSummary, summaryRows } from '@/components/checkout/OrderSummary'
import { orderLines } from '@/components/checkout/summary'
import type { OrderView } from '@/lib/orders'
import { ChangeMethod } from './ChangeMethod'
import { CopyButton } from './CopyButton'
import { DevSimulator } from './DevSimulator'
import { ExpiryBanner } from './ExpiryBanner'
import { groupDigits } from './format'
import { Instructions } from './Instructions'
import { billTabs, goPaySteps, qrSteps, vaTabs } from './howToPay'
import { MERCHANT } from './methods'
import { CheckNote, CheckStatusButton, PaymentWatcher } from './PaymentWatcher'
import { QrCard } from './QrCard'
import { SaveQr } from './SaveQr'
import { Steps } from './Steps'

// Links come from the gateway's response; only plain web links become buttons. GoPay's production deeplink
// is the app scheme (gojek://), so that one link may use it.
// ponytail: verify with one production GoPay charge before launch (docs say gojek://gopay/..., sandbox gives https).
const web = (url: string | null | undefined, appScheme = false) => (url && (appScheme ? /^(https?|gojek):\/\//i : /^https?:\/\//i).test(url) ? url : null)

const titleOf = (method: string) => (method.startsWith('va_') ? paymentLabel(method) : method === 'card' ? 'Bayar dengan kartu' : `Bayar dengan ${paymentLabel(method)}`)

const Heading = ({ children }: { children: ReactNode }) => <h2 className="serif m-0 mb-3.5 text-[20px] leading-[26px] font-[420]">{children}</h2>

function Note({ icon, children }: { icon: 'info' | 'check'; children: ReactNode }) {
  return (
    <p className="m-0 flex gap-2.5 rounded-sm bg-success-soft px-4 py-3.5 text-body-sm text-success">
      <Icon name={icon} size={18} className="mt-px" />
      <span>{children}</span>
    </p>
  )
}

/** A value to read out or paste into a bank app. `value` is what gets copied (digits only); `shown` is how it reads. */
function Detail({ label, value, shown = value, what, big }: { label: string; value: string; shown?: string; what: string; big?: boolean }) {
  return (
    <div>
      <div className="mb-1 text-body-sm text-ink-muted">{label}</div>
      <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-2">
        <span className={`min-w-0 font-semibold tabular-nums select-all ${big ? 'text-[clamp(22px,6vw,26px)] leading-8 tracking-[.02em]' : 'text-[22px] leading-[30px]'}`}>{shown}</span>
        <CopyButton value={value} what={what} />
      </div>
    </div>
  )
}

type Props = { view: OrderView; token: string; now: Date; mock: boolean; windows: Record<string, number> }

/** /bayar/<number>: what to do to pay, for the method the customer picked, while the order waits. */
export function WaitingScreen({ view, token, now, mock, windows }: Props) {
  const { order, payment, canChangeMethod } = view
  const method = payment?.method ?? order.paymentMethod
  const expiresAt = payment?.expiresAt ?? order.paymentExpiresAt
  const qrKind = method === 'qris' || method === 'ovo' || method === 'dana'
  const vaBank = method.startsWith('va_') && method !== 'va_mandiri' ? (payment?.bank ?? method.slice(3)) : null
  const snap = method === 'card' || method === 'kredivo' || method === 'akulaku'
  // A Snap link back to this very page (the mock gateway) isn't a destination worth a button.
  const redirectUrl = snap ? web(payment?.redirectUrl) : null
  const snapUrl = redirectUrl?.includes(`/bayar/${order.number}`) ? null : redirectUrl
  const deeplink = method === 'gopay' || method === 'shopeepay' ? web(payment?.deeplinkUrl, method === 'gopay') : null
  const walletName = paymentLabel(method)
  const hasCta = !!(snapUrl || deeplink)

  let body: ReactNode
  if (qrKind) {
    body = (
      <>
        <QrCard title={titleOf(method)} label="QRIS" qrString={payment?.qrString ?? null} qrImageUrl={payment?.qrImageUrl ?? null} expiresAt={expiresAt} now={now} />
        <div className="flex gap-2.5">
          <SaveQr filename={`qris-${order.number}`} />
          <CheckStatusButton />
        </div>
        <section>
          <Heading>Cara bayar</Heading>
          <Steps steps={qrSteps(method === 'qris' ? undefined : walletName)} />
        </section>
        <Note icon="info">Halaman ini berpindah sendiri saat pembayaran diterima. Kami hubungi kamu lewat WhatsApp bila ada kabar soal pengiriman.</Note>
      </>
    )
  } else if (method === 'gopay') {
    body = (
      <>
        <ExpiryBanner expiresAt={expiresAt} now={now} />
        {deeplink && (
          <div className="md:hidden">
            <Button href={deeplink} size="lg" full>
              Buka GoPay
            </Button>
          </div>
        )}
        <div className={deeplink ? 'hidden md:block' : ''}>
          <QrCard title="Bayar dengan GoPay" label="GoPay" qrString={payment?.qrString ?? null} qrImageUrl={payment?.qrImageUrl ?? null} expiresAt={null} now={now} />
        </div>
        <CheckStatusButton />
        <section>
          <Heading>Cara bayar</Heading>
          <div className={deeplink ? 'md:hidden' : 'hidden'}>
            <Steps steps={goPaySteps.phone} />
          </div>
          <div className={deeplink ? 'hidden md:block' : ''}>
            <Steps steps={goPaySteps.desktop} />
          </div>
        </section>
        <Note icon="info">Halaman ini berpindah sendiri saat pembayaran diterima. Kami hubungi kamu lewat WhatsApp bila ada kabar soal pengiriman.</Note>
      </>
    )
  } else if (method === 'shopeepay') {
    body = (
      <>
        <ExpiryBanner expiresAt={expiresAt} now={now} />
        {deeplink && (
          <Button href={deeplink} size="lg" full>
            Buka ShopeePay
          </Button>
        )}
        <CheckStatusButton />
        <section>
          <Heading>Cara bayar</Heading>
          <Steps steps={['Tekan Buka ShopeePay, aplikasi Shopee terbuka.', `Pastikan nama merchant ${MERCHANT} dan nominal sesuai.`, 'Konfirmasi dengan PIN ShopeePay.']} />
        </section>
        <Note icon="info">Di komputer? Pilih Ganti metode pembayaran, lalu QRIS, dan scan kodenya dari aplikasi ShopeePay.</Note>
      </>
    )
  } else if (vaBank && payment?.vaNumber) {
    body = (
      <>
        <ExpiryBanner expiresAt={expiresAt} now={now} />
        <section className="flex flex-col gap-[18px] rounded-md border border-line bg-linen-raised p-5">
          <Detail label="Nomor Virtual Account" value={payment.vaNumber} shown={groupDigits(payment.vaNumber)} what="nomor Virtual Account" big />
          <hr className="m-0 border-0 border-t border-line" />
          <div>
            <Detail label="Jumlah tepat" value={String(order.totalIdr)} shown={formatIDR(order.totalIdr)} what="jumlah" />
            <p className="m-0 mt-1 text-body-sm text-ink-muted">
              Nama penerima akan tampil sebagai <strong className="text-ink">{MERCHANT.toUpperCase()}</strong>.
            </p>
          </div>
        </section>
        <section>
          <Heading>Cara bayar</Heading>
          <Instructions tabs={vaTabs(vaBank, payment.vaNumber)} />
        </section>
        <Note icon="check">Pembayaran terverifikasi otomatis dalam hitungan menit. Tidak perlu kirim bukti transfer. Mau bayar nanti? Simpan tautan halaman ini; nomornya berlaku sampai batas waktu di atas.</Note>
      </>
    )
  } else if (method === 'va_mandiri' && payment?.billKey && payment.billerCode) {
    body = (
      <>
        <ExpiryBanner expiresAt={expiresAt} now={now} />
        <section className="flex flex-col gap-[18px] rounded-md border border-line bg-linen-raised p-5">
          <Detail label="Kode perusahaan" value={payment.billerCode} what="kode perusahaan" big />
          <hr className="m-0 border-0 border-t border-line" />
          <Detail label="Kode bayar" value={payment.billKey} shown={groupDigits(payment.billKey)} what="kode bayar" big />
          <hr className="m-0 border-0 border-t border-line" />
          <div>
            <Detail label="Jumlah tepat" value={String(order.totalIdr)} shown={formatIDR(order.totalIdr)} what="jumlah" />
            <p className="m-0 mt-1 text-body-sm text-ink-muted">
              Nama penerima akan tampil sebagai <strong className="text-ink">{MERCHANT.toUpperCase()}</strong>.
            </p>
          </div>
        </section>
        <section>
          <Heading>Cara bayar</Heading>
          <Instructions tabs={billTabs(payment.billerCode, payment.billKey)} />
        </section>
        <Note icon="check">Pembayaran terverifikasi otomatis dalam hitungan menit. Tidak perlu kirim bukti transfer. Mau bayar nanti? Simpan tautan halaman ini; kodenya berlaku sampai batas waktu di atas.</Note>
      </>
    )
  } else if (snap) {
    body = (
      <>
        <ExpiryBanner expiresAt={expiresAt} now={now} />
        <section className="flex flex-col gap-2 rounded-md border border-line bg-linen-raised p-5">
          <p className="serif m-0 text-[20px] leading-[26px] font-[420]">Lanjutkan di halaman Midtrans</p>
          <p className="m-0 text-label text-ink-muted">
            {method === 'card'
              ? 'Kamu mengisi data kartu di halaman aman Midtrans, lalu bank penerbit meminta kode OTP (3D Secure). TripleN tidak menyimpan data kartumu.'
              : `Kamu melanjutkan ke ${walletName} lewat halaman aman Midtrans, lalu memilih tenor di sana.`}{' '}
            Halaman ini berpindah sendiri saat pembayaran diterima.
          </p>
        </section>
        {snapUrl && (
          <Button href={snapUrl} size="lg" full>
            Lanjut ke pembayaran
          </Button>
        )}
        <CheckStatusButton primary={!snapUrl} />
      </>
    )
  } else {
    body = (
      <Note icon="info">Detail pembayaran untuk pesanan ini belum tersedia. Ganti metode pembayaran, atau hubungi kami lewat WhatsApp.</Note>
    )
  }

  const primaryCheck = !hasCta && (qrKind || vaBank || method === 'va_mandiri')

  return (
    <main className="mx-auto w-full max-w-page px-[clamp(16px,4vw,32px)] pb-[clamp(48px,6vw,80px)]">
      <PaymentWatcher number={order.number} token={token}>
        <div className="grid items-start gap-x-[clamp(28px,4vw,56px)] gap-y-8 pt-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:pt-10">
          <div className="mx-auto flex w-full max-w-[560px] min-w-0 flex-col gap-5">
            <header className="flex flex-col items-center gap-1 text-center">
              <h1 className="m-0 text-body font-semibold">{titleOf(method)}</h1>
              <p className="m-0 mt-3.5 inline-flex items-center gap-2 rounded-full bg-gold-soft px-3 py-1 text-body-sm font-semibold text-gold-ink">
                <span aria-hidden="true" className="size-2 rounded-full bg-gold-ink motion-safe:animate-pulse" />
                Menunggu pembayaran
              </p>
              <p className="m-0 mt-3.5 text-[34px] leading-11 font-semibold tracking-[-.01em] tabular-nums">{formatIDR(order.totalIdr)}</p>
              <p className="m-0 text-body-sm text-ink-muted tabular-nums">Pesanan {order.number}</p>
            </header>

            {body}

            <div className="flex flex-col items-stretch gap-1.5">
              {primaryCheck && <CheckStatusButton primary />}
              <CheckNote />
              {canChangeMethod && <ChangeMethod number={order.number} token={token} windows={windows} mode="link" />}
            </div>
            {mock && <DevSimulator number={order.number} token={token} />}
          </div>

          <aside aria-label="Ringkasan pesanan" className="hidden rounded-md border border-line bg-linen-raised p-6 lg:sticky lg:top-6 lg:block">
            <OrderSummary
              lines={orderLines(view.items)}
              rows={summaryRows({
                count: view.items.reduce((n, i) => n + i.quantity, 0),
                subtotalIdr: order.subtotalIdr,
                discountIdr: order.discountIdr,
                voucherCode: order.voucherCode,
                giftWrap: order.giftWrap,
                shippingLabel: order.courierService,
                shippingIdr: order.shippingIdr,
              })}
              totalLabel="Total bayar"
              totalIdr={order.totalIdr}
            />
          </aside>
        </div>
      </PaymentWatcher>
    </main>
  )
}
