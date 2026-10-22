import Link from 'next/link'
import { Logo } from '@triplen/ui'
import { CheckoutBack } from '@/components/checkout/CheckoutBack'
import { LockIcon } from '@/components/checkout/icons'

// Checkout is a tunnel: back, logo, a secure note, and no site navigation. Each page renders its own <main>.
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b border-line bg-linen">
        <div className="mx-auto grid h-[60px] max-w-page grid-cols-[1fr_auto_1fr] items-center px-1.5 md:h-[72px] md:px-[clamp(16px,4vw,32px)]">
          <CheckoutBack />
          <Link href="/" aria-label="TripleN, beranda" className="flex rounded-xs [--logo-h:32px] md:[--logo-h:40px]">
            <Logo ink="gold" height={40} loading="eager" style={{ height: 'var(--logo-h)' }} />
          </Link>
          <span className="flex h-11 items-center justify-end gap-2 pr-3 text-success md:pr-0 md:text-body-sm md:font-semibold">
            <LockIcon />
            <span className="max-md:sr-only">Checkout aman</span>
          </span>
        </div>
      </header>
      {children}
    </>
  )
}
