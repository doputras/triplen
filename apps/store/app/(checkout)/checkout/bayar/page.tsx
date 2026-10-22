import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { OrderError, PAYMENT_METHODS, getCheckoutDetails, paymentWindowMinutes, shippingFor } from '@triplen/db'
import { CheckoutSteps } from '@/components/checkout/CheckoutSteps'
import { OrderSummary, summaryRows } from '@/components/checkout/OrderSummary'
import { Recap } from '@/components/checkout/Recap'
import { bagLines } from '@/components/checkout/summary'
import { PaymentChoice } from '@/components/payment/PaymentChoice'
import { bagId, getBag } from '@/lib/bag'

export const metadata: Metadata = { title: 'Pembayaran', robots: { index: false } }

type Props = { searchParams: Promise<{ total?: string | string[] }> }

export default async function PaymentPage({ searchParams }: Props) {
  const [bag, details, { total }] = await Promise.all([getBag(), bagId().then(getCheckoutDetails), searchParams])
  if (!bag || bag.lines.length === 0) redirect('/keranjang')
  if (!details) redirect('/checkout')
  // The fee is quoted here, on the server, from the saved courier and address: nothing the browser sends sets it.
  const courier = await shippingFor(details, bag.kg).catch((e) => {
    if (e instanceof OrderError) return null
    throw e
  })
  if (!courier) redirect('/checkout?kurir=berubah')

  const totalIdr = bag.totalBeforeShippingIdr + courier.feeIdr
  const windows = Object.fromEntries(PAYMENT_METHODS.map((m) => [m, paymentWindowMinutes(m)]))

  return (
    <main className="mx-auto w-full max-w-page px-[clamp(16px,4vw,32px)] pb-[clamp(48px,6vw,80px)]">
      <CheckoutSteps current={2} />
      <PaymentChoice
        totalIdr={totalIdr}
        notice={total === 'berubah' ? 'Total pesananmu baru saja berubah. Cek lagi, lalu bayar.' : undefined}
        windows={windows}
        recap={<Recap details={details} courier={courier} />}
        summary={
          <OrderSummary
            lines={bagLines(bag)}
            rows={summaryRows({
              count: bag.count,
              subtotalIdr: bag.subtotalIdr,
              discountIdr: bag.discountIdr,
              voucherCode: bag.voucher?.code ?? null,
              giftWrap: bag.giftWrap,
              shippingLabel: courier.name,
              shippingIdr: courier.feeIdr,
              serviceFee: true,
            })}
            totalLabel="Total bayar"
            totalIdr={totalIdr}
          />
        }
      />
    </main>
  )
}
