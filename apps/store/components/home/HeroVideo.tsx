'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

const REDUCED = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  const query = window.matchMedia(REDUCED)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

/**
 * The hero's background: satin video, plum tint, a fade into the page, and the pause pill.
 * Renders absolutely positioned layers; the parent section must be `relative`.
 * With reduced motion the poster stays and the video never starts on its own.
 */
export function HeroVideo() {
  const video = useRef<HTMLVideoElement>(null)
  const reduced = useSyncExternalStore(subscribe, () => window.matchMedia(REDUCED).matches, () => false)
  // null until the video reports; then follows its real play/pause state (autoplay can be refused).
  const [playing, setPlaying] = useState<boolean | null>(null)
  const isPlaying = playing ?? !reduced

  useEffect(() => {
    const el = video.current
    if (!el) return
    if (reduced) el.pause()
    else el.play().catch(() => setPlaying(false))
  }, [reduced])

  function toggle() {
    const el = video.current
    if (!el) return
    if (el.paused) el.play().catch(() => setPlaying(false))
    else el.pause()
  }

  return (
    <>
      <video
        ref={video}
        muted
        loop
        playsInline
        preload="metadata"
        poster="/video/hero-satin-poster.jpg"
        aria-hidden="true"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        className="absolute inset-0 size-full object-cover"
      >
        <source src="/video/hero-satin.mp4" type="video/mp4" />
      </video>
      {/* Plum tint (Day) / plum-black tint (Night), then a fade into the page ground. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[rgb(43_22_40/0.6)] md:bg-[rgb(43_22_40/0.58)] [[data-theme=night]_&]:bg-[rgb(27_22_32/0.76)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[110px] bg-linear-to-b from-linen/0 to-linen md:h-[140px]"
      />
      <button
        type="button"
        onClick={toggle}
        aria-label={isPlaying ? 'Jeda video latar' : 'Putar video latar'}
        className="absolute top-[70px] right-3 z-20 flex h-8 items-center gap-[5px] rounded-full bg-[rgb(43_22_40/0.55)] px-2.5 text-[11px] font-semibold text-on-plum-deep inset-ring-1 inset-ring-on-plum-deep/35 md:top-24 md:right-[clamp(12px,3vw,32px)] md:h-9 md:gap-1.5 md:px-3 md:text-caption"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d={isPlaying ? 'M7 5h4v14H7zM13 5h4v14h-4z' : 'M8 5v14l11-7z'} />
        </svg>
        {isPlaying ? 'Jeda' : 'Putar'}
      </button>
    </>
  )
}
