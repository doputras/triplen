'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronLeftIcon } from './icons'

// The designs' back arrow: where it goes depends on the step. Order pages have nowhere to go back to.
const BACK: Record<string, { href: string; label: string }> = {
  '/checkout': { href: '/keranjang', label: 'Kembali ke keranjang' },
  '/checkout/bayar': { href: '/checkout', label: 'Kembali ke pengiriman' },
}

export function CheckoutBack() {
  const back = BACK[usePathname()]
  if (!back) return <span aria-hidden="true" className="size-11" />
  return (
    <Link href={back.href} aria-label={back.label} className="flex size-11 items-center justify-center text-ink">
      <ChevronLeftIcon size={22} />
    </Link>
  )
}
