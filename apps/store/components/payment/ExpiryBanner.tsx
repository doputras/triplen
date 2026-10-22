import { ClockIcon } from '@/components/checkout/icons'
import { Countdown } from './Countdown'
import { dayAndTime, dayWord, wib } from './format'

/**
 * "Bayar sebelum 14.32 WIB" with the time left underneath. Today shows just the clock time; later days add the
 * date. Always derived from the real expiry, never from a fixed promise.
 */
export function ExpiryBanner({ expiresAt, now }: { expiresAt: Date | null; now: Date }) {
  if (!expiresAt) return null
  return (
    <div className="rounded-md bg-gold-soft px-4 py-3.5 text-gold-ink">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-label font-semibold">
        <span className="flex items-center gap-2.5">
          <ClockIcon size={18} />
          Bayar sebelum
        </span>
        <span className="tabular-nums">{dayWord(expiresAt, now) === 'hari ini' ? wib(expiresAt) : dayAndTime(expiresAt)}</span>
      </div>
      <Countdown expiresAt={expiresAt.getTime()} serverNow={now.getTime()} className="m-0 mt-1 pl-7 text-body-sm" />
    </div>
  )
}
