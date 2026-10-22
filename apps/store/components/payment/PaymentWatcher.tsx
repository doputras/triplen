'use client'

import { createContext, use, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@triplen/ui'
import { getPaymentStatus } from '@/app/actions/checkout'
import { RefreshIcon } from '@/components/checkout/icons'

type Watch = { check: () => void; checking: boolean; note: string | null }
const WatchContext = createContext<Watch | null>(null)

const useWatch = () => {
  const w = use(WatchContext)
  if (!w) throw new Error('Rendered outside <PaymentWatcher>')
  return w
}

/**
 * Keeps the waiting screen honest: asks for the payment status every 5 s (not while the tab is hidden) and
 * moves to the status page the moment the phase is no longer "awaiting payment". The buttons below read from it.
 */
export function PaymentWatcher({ number, token, children }: { number: string; token: string; children: ReactNode }) {
  const router = useRouter()
  const [checking, setChecking] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const busy = useRef(false)
  const moved = useRef(false)

  const run = useCallback(
    async (manual: boolean) => {
      if (busy.current || moved.current) return
      busy.current = true
      if (manual) {
        setChecking(true)
        setNote(null)
      }
      try {
        const r = await getPaymentStatus(number, token)
        if (r.ok && r.phase !== 'awaiting_payment') {
          moved.current = true
          router.replace(`/pesanan/${number}?t=${encodeURIComponent(token)}`)
        } else if (manual) {
          setNote(r.ok ? 'Pembayaran belum kami terima. Biasanya masuk dalam hitungan detik; halaman ini berpindah sendiri.' : r.message)
        }
      } catch {
        if (manual) setNote('Status belum bisa diperiksa. Coba lagi sebentar.')
      } finally {
        busy.current = false
        if (manual) setChecking(false)
      }
    },
    [number, token, router],
  )

  useEffect(() => {
    const poll = () => {
      if (!document.hidden) void run(false)
    }
    const id = setInterval(poll, 5000)
    document.addEventListener('visibilitychange', poll) // catch up right away when the tab comes back
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', poll)
    }
  }, [run])

  return <WatchContext value={{ check: () => void run(true), checking, note }}>{children}</WatchContext>
}

/** "Cek status" (secondary, with an icon) or "Saya sudah bayar" (the page's one primary button). */
export function CheckStatusButton({ primary }: { primary?: boolean }) {
  const { check, checking } = useWatch()
  return primary ? (
    <Button size="lg" full onClick={check} disabled={checking} aria-busy={checking}>
      Saya sudah bayar
    </Button>
  ) : (
    <Button variant="secondary" onClick={check} disabled={checking} aria-busy={checking} className="flex-1">
      <span className="inline-flex items-center gap-2">
        <RefreshIcon size={18} />
        Cek status
      </span>
    </Button>
  )
}

/** The answer to a manual check, announced politely. Always rendered so the live region exists before it speaks. */
export function CheckNote() {
  const { note } = useWatch()
  return (
    <p role="status" className={note ? 'm-0 text-center text-body-sm text-ink-muted' : 'sr-only'}>
      {note}
    </p>
  )
}
