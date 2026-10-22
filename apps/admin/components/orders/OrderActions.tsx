'use client'

import { useActionState } from 'react'
import { Button, InlineMessage, TextField } from '@triplen/ui'
import type { OrderStatus } from '@triplen/db'
import { advanceOrder } from '@/app/(studio)/pesanan/actions'

const STEP: Partial<Record<OrderStatus, { hint: string; button: string }>> = {
  paid: { hint: 'Pembayaran sudah masuk. Kemas set ini, lalu tandai sudah dikemas.', button: 'Tandai sudah dikemas' },
  packed: { hint: 'Serahkan paket ke kurir, lalu catat nomor resinya.', button: 'Tandai sudah dikirim' },
  shipped: { hint: 'Paket sedang di jalan. Tandai selesai setelah pelanggan menerimanya.', button: 'Tandai sudah diterima' },
}

const NOTE: Partial<Record<OrderStatus, string>> = {
  pending_payment: 'Menunggu pembayaran. Pesanan ini bergerak sendiri setelah pembayaran masuk, dan stoknya ditahan sampai batas waktu bayar.',
  delivered: 'Pesanan ini sudah selesai.',
  expired: 'Waktu bayar habis. Stok yang ditahan sudah dikembalikan.',
  cancelled: 'Pesanan ini dibatalkan. Stok yang ditahan sudah dikembalikan.',
  refunded: 'Dana pesanan ini sudah dikembalikan.',
}

/** The next step for an order: pack, ship (with the resi) or finish. Hidden steps explain why there is nothing to do. */
export function OrderActions({ number, status, canAct }: { number: string; status: OrderStatus; canAct: boolean }) {
  const [state, action, pending] = useActionState(advanceOrder, null)
  const step = STEP[status]

  if (!step) return <p className="m-0 text-body-sm text-ink-muted">{NOTE[status]}</p>
  if (!canAct) return <p className="m-0 text-body-sm text-ink-muted">Perananmu hanya bisa melihat pesanan. Minta rekan di gudang atau admin untuk memprosesnya.</p>

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="number" value={number} />
      <input type="hidden" name="from" value={status} />
      <p className="m-0 text-body-sm text-ink-muted">{step.hint}</p>
      {status === 'packed' && <TextField label="Nomor resi" name="tracking" required autoComplete="off" placeholder="Contoh: JNE0012345678" />}
      {state && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      <Button type="submit" full disabled={pending}>
        {pending ? 'Menyimpan…' : step.button}
      </Button>
    </form>
  )
}
