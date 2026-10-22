import QRCode from 'qrcode'
import { Logo } from '@triplen/ui'
import { ClockIcon } from '@/components/checkout/icons'
import { Countdown } from './Countdown'
import { dayWord, wib } from './format'
import { MERCHANT } from './methods'

// A QR has to stay dark-on-light in Night too, or phone cameras can't read it, so these two don't follow the
// theme tokens: the dark is Day's `ink`, the light is `fabric-cream` (the one cream that never changes).
const QR_COLORS = { dark: '#2a2030', light: '#fbf6ea' }

async function qrSvg(payload: string): Promise<string | null> {
  try {
    return await QRCode.toString(payload, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: QR_COLORS })
  } catch {
    return null // a payload the library can't encode: fall back to the gateway's image
  }
}

type Props = {
  title: string
  label: string
  qrString: string | null
  qrImageUrl: string | null
  expiresAt: Date | null
  now: Date
}

/** The QR in the design's gold-trimmed card. Rendered on the server as inline SVG; the mock gateway has no image to show. */
export async function QrCard({ title, label, qrString, qrImageUrl, expiresAt, now }: Props) {
  const svg = qrString ? await qrSvg(qrString) : null
  const image = qrImageUrl && /^https?:\/\//i.test(qrImageUrl) ? qrImageUrl : null
  return (
    <section
      aria-label={title}
      className="mx-auto flex w-full max-w-[360px] flex-col items-center gap-3.5 rounded-md bg-linen-raised p-[22px] shadow-[inset_0_0_0_5px_var(--color-linen-raised),inset_0_0_0_6px_var(--color-gold)] md:max-w-[420px]"
    >
      <div className="flex w-full items-center justify-between">
        <span className="text-body font-extrabold tracking-[.04em]">{label}</span>
        <Logo variant="mark" ink="gold" height={26} alt="" />
      </div>
      {svg || image ? (
        <div data-qr className="w-full max-w-[280px] rounded-sm bg-fabric-cream p-4 md:max-w-[340px] md:p-5">
          {svg ? (
            <div role="img" aria-label={`Kode QR pembayaran ${label}`} className="[&>svg]:block [&>svg]:size-full" dangerouslySetInnerHTML={{ __html: svg }} />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element -- Midtrans-hosted image on a host next/image isn't configured for
            <img src={image!} alt={`Kode QR pembayaran ${label}`} referrerPolicy="no-referrer" className="block size-full" />
          )}
        </div>
      ) : (
        <p className="m-0 py-8 text-center text-body-sm text-ink-muted">Kode QR belum tersedia. Ganti metode pembayaran atau coba lagi sebentar.</p>
      )}
      <p className="m-0 text-center font-semibold">{MERCHANT}</p>
      {expiresAt && (
        <>
          <hr className="m-0 w-full border-0 border-t border-line" />
          <div className="flex flex-col items-center gap-1 text-center text-label">
            <p className="m-0 flex items-center gap-2">
              <ClockIcon size={18} />
              <span>
                Kode berlaku sampai <strong className="tabular-nums">{wib(expiresAt)}</strong> {dayWord(expiresAt, now)}
              </span>
            </p>
            <Countdown expiresAt={expiresAt.getTime()} serverNow={now.getTime()} className="m-0 text-body-sm text-ink-muted" />
          </div>
        </>
      )}
    </section>
  )
}
