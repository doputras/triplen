'use client'

import { useSyncExternalStore } from 'react'
import { remaining } from './format'

// One shared clock for every countdown on the page. The server's time is the snapshot during hydration,
// so the first paint matches and the live value takes over right after.
let current = 0
let timer: ReturnType<typeof setInterval> | undefined
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  if (listeners.size === 1) {
    current = Date.now()
    timer = setInterval(() => {
      current = Date.now()
      listeners.forEach((l) => l())
    }, 1000)
  }
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) clearInterval(timer)
  }
}

/** "Sisa waktu 14 menit 32 detik", ticking. `role="timer"` is not announced on every tick. */
export function Countdown({ expiresAt, serverNow, className }: { expiresAt: number; serverNow: number; className?: string }) {
  const now = useSyncExternalStore(subscribe, () => current || serverNow, () => serverNow)
  const left = expiresAt - now
  return (
    <p role="timer" className={className}>
      {left > 0 ? (
        <>
          Sisa waktu <strong className="font-semibold tabular-nums">{remaining(left)}</strong>
        </>
      ) : (
        'Waktu bayar habis. Kami cek sekali lagi, lalu halaman ini berpindah.'
      )}
    </p>
  )
}
