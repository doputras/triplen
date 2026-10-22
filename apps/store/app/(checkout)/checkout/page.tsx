import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { getCheckoutDetails } from '@triplen/db'
import { CheckoutForm, type CheckoutValues } from '@/components/checkout/CheckoutForm'
import { CheckoutSteps } from '@/components/checkout/CheckoutSteps'
import { bagLines, groupNumber, nationalNumber } from '@/components/checkout/summary'
import { bagId, getBag } from '@/lib/bag'

export const metadata: Metadata = { title: 'Pengiriman', robots: { index: false } }

export default async function CheckoutPage() {
  const [bag, saved] = await Promise.all([getBag(), bagId().then(getCheckoutDetails)])
  if (!bag || bag.lines.length === 0) redirect('/keranjang')

  const initial: CheckoutValues = {
    name: saved?.name ?? '',
    whatsapp: saved ? groupNumber(nationalNumber(saved.whatsapp)) : '',
    email: saved?.email ?? '',
    addressLine: saved?.addressLine ?? '',
    district: saved?.district ?? '',
    city: saved?.city ?? '',
    province: saved?.province ?? '',
    postalCode: saved?.postalCode ?? '',
    addressNote: saved?.addressNote ?? '',
    courier: saved?.courier ?? '',
  }

  return (
    <main className="mx-auto w-full max-w-page px-[clamp(16px,4vw,32px)] pb-[clamp(48px,6vw,80px)]">
      <h1 className="sr-only">Pengiriman</h1>
      <CheckoutSteps current={1} />
      <CheckoutForm
        initial={initial}
        lines={bagLines(bag)}
        totals={{ count: bag.count, subtotalIdr: bag.subtotalIdr, discountIdr: bag.discountIdr, voucherCode: bag.voucher?.code ?? null, giftWrap: bag.giftWrap }}
      />
    </main>
  )
}
