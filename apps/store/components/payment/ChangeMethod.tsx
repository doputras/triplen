'use client'

import { useId, useState } from 'react'
import type { PaymentMethod } from '@triplen/db'
import { paymentLabel } from '@triplen/db/payment-methods'
import { Button, InlineMessage } from '@triplen/ui'
import { changePaymentMethod } from '@/app/actions/checkout'
import { MethodPicker } from './MethodPicker'

type Props = {
  number: string
  token: string
  windows: Record<string, number>
  /** `link`: the quiet "Ganti metode pembayaran" under a waiting screen. `retry`: the failed screen's two buttons. */
  mode: 'link' | 'retry'
}

/** Starts a new payment attempt with another method on the same order. */
export function ChangeMethod({ number, token, windows, mode }: Props) {
  const [open, setOpen] = useState(false)
  const [method, setMethod] = useState<PaymentMethod>('qris')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const panel = useId()

  async function change(to: PaymentMethod) {
    setBusy(true)
    setError(null)
    try {
      const result = await changePaymentMethod(number, token, to)
      if (result.ok) {
        window.location.assign(result.redirect)
        return
      }
      setError(result.message)
    } catch {
      setError('Metode pembayaran belum bisa diganti. Coba lagi sebentar.')
    }
    setBusy(false)
  }

  const toggle = (
    <Button
      variant={mode === 'retry' ? 'primary' : 'quiet'}
      size={mode === 'retry' ? 'lg' : 'md'}
      full={mode === 'retry'}
      aria-expanded={open}
      aria-controls={panel}
      onClick={() => setOpen(!open)}
    >
      {mode === 'retry' ? 'Pilih metode lain' : 'Ganti metode pembayaran'}
    </Button>
  )

  return (
    <div className="flex w-full flex-col items-stretch gap-3">
      {toggle}
      {mode === 'retry' && (
        <Button variant="secondary" full disabled={busy} onClick={() => change('qris')}>
          Bayar cepat dengan QRIS
        </Button>
      )}
      <div id={panel} hidden={!open} className="flex flex-col gap-3 rounded-md border border-line bg-linen-raised p-4 text-left">
        <MethodPicker value={method} onChange={setMethod} windows={windows} compact />
        {error && <InlineMessage tone="danger">{error}</InlineMessage>}
        <Button variant="secondary" full disabled={busy} aria-busy={busy} onClick={() => change(method)}>
          Pakai {paymentLabel(method)}
        </Button>
      </div>
      {error && !open && <InlineMessage tone="danger">{error}</InlineMessage>}
    </div>
  )
}
