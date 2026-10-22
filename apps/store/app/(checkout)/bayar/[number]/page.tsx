import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { PAYMENT_METHODS, paymentWindowMinutes } from '@triplen/db'
import { WaitingScreen } from '@/components/payment/WaitingScreen'
import { getOrderView } from '@/lib/orders'

// The link is the key to the order, so keep it out of search results and out of Referer headers.
export const metadata: Metadata = { title: 'Menunggu pembayaran', robots: { index: false, follow: false }, referrer: 'no-referrer' }

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string | string[] }> }

export default async function WaitingPage({ params, searchParams }: Props) {
  const [{ number }, { t }] = await Promise.all([params, searchParams])
  const token = typeof t === 'string' ? t : ''
  const view = await getOrderView(number, token)
  if (!view) notFound()
  if (view.phase !== 'awaiting_payment') redirect(`/pesanan/${number}?t=${encodeURIComponent(token)}`)

  // The mock gateway is what simulatePayment accepts; decided here so production never ships the panel.
  const mock = !process.env.MIDTRANS_SERVER_KEY && process.env.NODE_ENV !== 'production'
  const windows = Object.fromEntries(PAYMENT_METHODS.map((m) => [m, paymentWindowMinutes(m)]))
  return <WaitingScreen view={view} token={token} now={new Date()} mock={mock} windows={windows} />
}
