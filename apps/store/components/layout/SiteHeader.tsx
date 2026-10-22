import { cookies } from 'next/headers'
import Link from 'next/link'
import { Icon, Logo } from '@triplen/ui'
import { getBag } from '@/lib/bag'
import { THEME_COOKIE, parseTheme } from '@/lib/theme'
import { MobileMenu } from './MobileMenu'
import { ThemeToggle } from './ThemeToggle'

// "Hadiah" shares /koleksi for now: the gift-wrap note lives on the bag page.
const LINKS = [
  { href: '/koleksi', label: 'Semua set' },
  { href: '/koleksi?urut=terbaru', label: 'New in' },
  { href: '/koleksi', label: 'Hadiah' },
]

const ICON_LINK = 'flex size-11 items-center justify-center text-inherit'

/**
 * `overlay` sits on the home's video hero (cream lockup, translucent rule).
 * `solid` is the inner pages' header: linen ground, gold lockup.
 */
export async function SiteHeader({ variant }: { variant: 'overlay' | 'solid' }) {
  const [bag, jar] = await Promise.all([getBag(), cookies()])
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value)
  const count = bag?.count ?? 0
  const overlay = variant === 'overlay'

  const search = (cls: string) => (
    <Link href="/koleksi" aria-label="Cari" className={`${ICON_LINK} ${cls}`}>
      <Icon name="search" size={21} />
    </Link>
  )

  return (
    <header className={`border-b ${overlay ? 'border-on-plum-deep/20 text-on-plum-deep' : 'border-line bg-linen text-ink'}`}>
      <div className="mx-auto grid h-[60px] max-w-[1280px] grid-cols-[1fr_auto_1fr] items-center px-1.5 md:h-[76px] md:px-[clamp(16px,4vw,40px)]">
        <div className="flex items-center">
          <MobileMenu links={LINKS} />
          {search('md:hidden')}
          <nav aria-label="Utama" className="hidden gap-[26px] text-[13px] font-semibold tracking-[.04em] md:flex">
            {LINKS.map((l) => (
              <Link key={l.label} href={l.href} className="inline-flex min-h-11 items-center text-inherit no-underline hover:underline">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <Link
          href="/"
          aria-label="TripleN, beranda"
          className={`flex rounded-xs ${overlay ? '[--logo-h:34px] md:[--logo-h:44px]' : '[--logo-h:32px] md:[--logo-h:44px]'}`}
        >
          <Logo ink={overlay ? 'cream' : 'gold'} height={44} loading="eager" style={{ height: 'var(--logo-h)' }} />
        </Link>

        <div className="flex items-center justify-end">
          {search('max-md:hidden')}
          <ThemeToggle theme={theme} />
          <Link
            href="/keranjang"
            aria-label={count > 0 ? `Keranjang, ${count} barang` : 'Keranjang, kosong'}
            className={`relative ${ICON_LINK}`}
          >
            <Icon name="bag" size={21} />
            {count > 0 && (
              <span
                // Cream on the dark video; plum on the solid header.
                className={`absolute top-1.5 right-1 h-4 min-w-4 rounded-full px-1 text-center text-[10px] leading-4 font-bold tabular-nums ${overlay ? 'bg-on-plum-deep text-plum-deep' : 'bg-plum text-on-plum'}`}
              >
                {count}
              </span>
            )}
          </Link>
        </div>
      </div>
    </header>
  )
}
