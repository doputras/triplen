'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Icon } from '@triplen/ui'
import { THEME_COOKIE, type Theme } from '@/lib/theme'

/** The moon: Day / Night. Sets the cookie the root layout reads, flips the attribute at once, then refreshes server content. */
export function ThemeToggle({ theme }: { theme: Theme }) {
  const router = useRouter()
  const [current, setCurrent] = useState(theme)
  const night = current === 'night'

  function toggle() {
    const next: Theme = night ? 'day' : 'night'
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`
    document.documentElement.dataset.theme = next
    setCurrent(next)
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={night ? 'Kembali ke mode siang' : 'Mode malam'}
      className={`flex size-11 items-center justify-center ${night ? 'text-gold' : ''}`}
    >
      <Icon name="moon" size={21} className={night ? 'fill-current' : undefined} />
    </button>
  )
}
