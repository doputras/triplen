'use client'

import { useEffect } from 'react'

const KEY = 'tn_recent'

/** Remembers the last 8 sets this browser looked at (slugs, newest first) for "baru dilihat" lists. */
export function RecentlyViewed({ slug }: { slug: string }) {
  useEffect(() => {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
      const slugs = Array.isArray(stored) ? stored.filter((s): s is string => typeof s === 'string') : []
      localStorage.setItem(KEY, JSON.stringify([slug, ...slugs.filter((s) => s !== slug)].slice(0, 8)))
    } catch {
      // Storage blocked or full: the list is a convenience only.
    }
  }, [slug])
  return null
}
