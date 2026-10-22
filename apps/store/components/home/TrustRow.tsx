import { Icon, Logo } from '@triplen/ui'
import type { Theme } from '@/lib/theme'

const ITEM = 'flex flex-[1_1_260px] items-start gap-3.5 border-t border-line px-5 py-6 first:border-t-0 md:border-t-0'

/** The reassurance row under the grid: the plum box, size exchange, payment. */
export function TrustRow({ theme }: { theme: Theme }) {
  const gift =
    theme === 'night'
      ? { title: 'Bungkus kado, gratis', body: 'Kotak plum dengan kartu tulisan tangan. Pilih di keranjang.' }
      : { title: 'Datang dalam kotak plum', body: 'Pita ric-rac dan kartu tulisan tangan, gratis.' }
  return (
    <section className="mx-auto max-w-[1280px] px-4 pt-[72px] pb-14 md:px-[clamp(16px,4vw,40px)] md:pt-[clamp(72px,9vw,120px)] md:pb-[clamp(56px,7vw,88px)]">
      <div className="flex flex-wrap border-y border-line">
        <div className={ITEM}>
          <Logo variant="mark" ink="gold" height={26} alt="" className="shrink-0" />
          <div>
            <div className="font-semibold">{gift.title}</div>
            <div className="text-body-sm text-ink-muted md:text-label">{gift.body}</div>
          </div>
        </div>
        <div className={ITEM}>
          <Icon name="return" size={24} className="text-plum" />
          <div>
            <div className="font-semibold">Tukar ukuran gratis</div>
            <div className="text-body-sm text-ink-muted md:text-label">Dalam 14 hari, selama label masih terpasang.</div>
          </div>
        </div>
        <div className={ITEM}>
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0 text-plum"
          >
            <rect x="5" y="10" width="14" height="10" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3" />
          </svg>
          <div>
            <div className="font-semibold">Bayar dengan tenang</div>
            <div className="text-body-sm text-ink-muted md:text-label">QRIS, Virtual Account, e-wallet, kartu, PayLater.</div>
          </div>
        </div>
      </div>
    </section>
  )
}
