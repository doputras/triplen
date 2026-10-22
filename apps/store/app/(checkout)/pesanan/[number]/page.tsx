import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { PAYMENT_METHODS, paymentWindowMinutes } from '@triplen/db'
import { PaidOutcome, ProblemOutcome } from '@/components/payment/OrderOutcome'
import { getOrderView } from '@/lib/orders'

export const metadata: Metadata = { title: 'Status pesanan', robots: { index: false, follow: false }, referrer: 'no-referrer' }

type Props = { params: Promise<{ number: string }>; searchParams: Promise<{ t?: string | string[] }> }

export default async function OrderStatusPage({ params, searchParams }: Props) {
  const [{ number }, { t }] = await Promise.all([params, searchParams])
  const token = typeof t === 'string' ? t : ''
  const view = await getOrderView(number, token)
  if (!view) notFound()
  if (view.phase === 'awaiting_payment') redirect(`/bayar/${number}?t=${encodeURIComponent(token)}`)
  if (view.phase === 'paid') return <PaidOutcome view={view} />

  const windows = Object.fromEntries(PAYMENT_METHODS.map((m) => [m, paymentWindowMinutes(m)]))
  return <ProblemOutcome view={view} token={token} now={new Date()} windows={windows} />
}
