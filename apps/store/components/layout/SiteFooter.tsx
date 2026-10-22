import Link from 'next/link'
import { Logo } from '@triplen/ui'
import { NewsletterForm } from './NewsletterForm'

const LINK = 'text-on-plum-deep'

/** plum-deep ground, so focus rings inside are cream (the plum default would vanish). */
export function SiteFooter() {
  return (
    <footer className="bg-plum-deep text-on-plum-deep [&_:focus-visible]:outline-on-plum-deep">
      <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-9 px-4 pt-12 pb-8 md:px-[clamp(16px,4vw,40px)] md:pt-[clamp(48px,6vw,72px)]">
        <div className="flex max-w-[420px] flex-[1_1_320px] flex-col gap-4">
          <Logo ink="cream" height={48} alt="TripleN" className="self-start" />
          <p className="serif m-0 text-[20px] leading-7 font-[360] italic">
            Halaman baru di buku set, sebulan sekali, langsung ke emailmu.
          </p>
          <NewsletterForm />
        </div>
        <div className="flex flex-wrap gap-12 text-label">
          <nav aria-label="Bantuan" className="flex flex-col gap-2.5">
            <div className="eyebrow text-on-plum-deep/80">Bantuan</div>
            <Link href="/set/sky-gingham-set#ukuran" className={`${LINK} no-underline hover:underline`}>
              Panduan ukuran
            </Link>
            <Link href="/koleksi" className={`${LINK} no-underline hover:underline`}>
              Pengiriman
            </Link>
            <Link href="/koleksi" className={`${LINK} no-underline hover:underline`}>
              Cara bayar
            </Link>
          </nav>
          <nav aria-label="Kontak" className="flex flex-col gap-2.5">
            <div className="eyebrow text-on-plum-deep/80">Kontak</div>
            <a href="mailto:triplen.sleepwear@gmail.com" className={LINK}>
              triplen.sleepwear@gmail.com
            </a>
            <a href="https://instagram.com/triplen.collections" target="_blank" rel="noopener noreferrer" className={LINK}>
              @triplen.collections
            </a>
          </nav>
        </div>
      </div>
    </footer>
  )
}
