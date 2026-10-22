'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@triplen/ui'
import { simulatePayment } from '@/app/actions/checkout'

const OUTCOMES = [
  { outcome: 'settlement', label: 'Simulasikan bayar' },
  { outcome: 'expire', label: 'Simulasikan kedaluwarsa' },
  { outcome: 'deny', label: 'Simulasikan ditolak' },
] as const

/** Development only (the page renders it only with the mock gateway): fakes what Midtrans would report. */
export function DevSimulator({ number, token }: { number: string; token: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  async function run(outcome: (typeof OUTCOMES)[number]['outcome']) {
    setBusy(true)
    setNote(null)
    const r = await simulatePayment(number, token, outcome)
    setNote(r.ok ? `Hasil: ${r.outcome}` : r.message)
    setBusy(false)
    router.refresh()
  }

  return (
    <section aria-label="Mode pengembangan" className="rounded-md border border-dashed border-line-strong p-4">
      <p className="eyebrow m-0 text-ink-muted">Mode pengembangan</p>
      <p className="m-0 mt-1 text-body-sm text-ink-muted">Gateway pembayaran palsu aktif. Panel ini tidak tampil di produksi.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {OUTCOMES.map((o) => (
          <Button key={o.outcome} variant="secondary" size="sm" disabled={busy} onClick={() => run(o.outcome)}>
            {o.label}
          </Button>
        ))}
      </div>
      <p role="status" className="m-0 mt-2 text-body-sm text-ink-muted">
        {note}
      </p>
    </section>
  )
}
