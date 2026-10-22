'use client'

import { useState, type ReactNode } from 'react'
import type { PaymentMethod } from '@triplen/db'
import { Button, InlineMessage, SplitHeadline, formatIDR } from '@triplen/ui'
import { placeOrder } from '@/app/actions/checkout'
import { LockIcon, ShieldIcon } from '@/components/checkout/icons'
import { windowLabel } from './format'
import { MethodPicker } from './MethodPicker'
import { payLabel } from './methods'

/**
 * Step 2. Nothing exists yet: the order is created when the customer presses pay, so there is no QR or VA
 * number to show here. `recap` and `summary` are server-rendered slots for the left and right columns.
 */
export function PaymentChoice({
  totalIdr,
  notice,
  windows,
  recap,
  summary,
}: {
  totalIdr: number
  /** Shown on arrival: the total changed since the customer last looked. */
  notice?: string
  windows: Record<string, number>
  recap: ReactNode
  summary: ReactNode
}) {
  const [method, setMethod] = useState<PaymentMethod>('qris')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(notice ?? null)

  async function pay() {
    setBusy(true)
    setError(null)
    try {
      // The total shown is sent back so the server can refuse a different one; it never sets the price.
      const result = await placeOrder(method, totalIdr)
      if (result.ok) {
        window.location.assign(result.redirect) // may be Midtrans' own page (card, PayLater), so a full navigation
        return
      }
      setError(result.message)
    } catch {
      setError('Pembayaran belum bisa diproses. Coba lagi sebentar.')
    }
    setBusy(false)
  }

  return (
    <div className="grid items-start gap-x-[clamp(28px,4vw,56px)] gap-y-6 pt-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:pt-8">
      <div className="flex min-w-0 flex-col gap-7">
        {recap}
        <div>
          <div className="mb-[18px]">
            <SplitHeadline as="h1" bold="Pay" italic="gently." size="sm" />
            <p className="m-0 mt-2.5 text-label text-ink-muted">
              Pilih cara bayar yang paling nyaman. Semua transaksi dienkripsi dan diproses oleh Midtrans.
            </p>
          </div>
          <MethodPicker value={method} onChange={setMethod} windows={windows} />
        </div>
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:rounded-md lg:border lg:border-line lg:bg-linen-raised lg:p-6">
        <div className="rounded-md bg-oat p-4 lg:bg-transparent lg:p-0">{summary}</div>
        <p className="m-0 text-body-sm text-ink-muted">
          Setelah kamu menekan tombol bayar, ada {windowLabel(windows[method] ?? 0)} untuk menyelesaikan pembayaran. Selama itu set-mu kami tahan.
        </p>
        {error && <InlineMessage tone="danger">{error}</InlineMessage>}
        <Button size="lg" full disabled={busy} aria-busy={busy} onClick={pay}>
          <span className="inline-flex items-center gap-2.5">
            <LockIcon size={18} />
            {payLabel(method, formatIDR(totalIdr))}
          </span>
        </Button>
        <p className="m-0 flex items-start gap-2.5 text-caption text-ink-muted">
          <span className="mt-px text-success">
            <ShieldIcon size={18} />
          </span>
          <span>Pembayaran diproses oleh Midtrans dengan enkripsi. TripleN tidak menyimpan data kartumu.</span>
        </p>
      </aside>
    </div>
  )
}
