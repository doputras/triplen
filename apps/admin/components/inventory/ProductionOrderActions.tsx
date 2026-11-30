'use client'

import { useActionState } from 'react'
import { Button, InlineMessage } from '@triplen/ui'
import { advanceOrder, cancelOrder } from '@/app/(studio)/produk/produksi/actions'
import { STEP_LABEL, nextStage, type PoStage } from './production'

/**
 * "Lanjut ke {tahap}" (from QC: "Tandai selesai") and "Batalkan PO" for an open order. Both send the stage the page showed,
 * so the server moves it only if it is still there; the button stays disabled while the request runs.
 */
export function ProductionOrderActions({ number, stage }: { number: string; stage: Exclude<PoStage, 'done' | 'cancelled'> }) {
  const [advanced, advance, advancing] = useActionState(advanceOrder, null)
  const [cancelled, cancel, cancelling] = useActionState(cancelOrder, null)
  const next = nextStage(stage)
  const state = cancelled ?? advanced
  const busy = advancing || cancelling

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <form action={advance}>
          <input type="hidden" name="number" value={number} />
          <input type="hidden" name="from" value={stage} />
          <Button type="submit" disabled={busy}>
            {next === 'done' ? 'Tandai selesai' : `Lanjut ke ${STEP_LABEL[next as keyof typeof STEP_LABEL]}`}
          </Button>
        </form>
        <form action={cancel}>
          <input type="hidden" name="number" value={number} />
          <input type="hidden" name="from" value={stage} />
          <Button type="submit" variant="secondary" disabled={busy}>
            Batalkan PO
          </Button>
        </form>
      </div>
      {state?.ok === false && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      {state?.ok === true && <InlineMessage tone="success">{state.message}</InlineMessage>}
    </div>
  )
}
