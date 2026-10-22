'use client'

import { useEffect, useState } from 'react'
import { CopyIcon } from '@/components/checkout/icons'
import { Icon } from '@triplen/ui'

/** Copies `value` to the clipboard and says so: "Salin" -> "Tersalin" for a couple of seconds. */
export function CopyButton({ value, what }: { value: string; what: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (state === 'idle') return
    const id = setTimeout(() => setState('idle'), 2500)
    return () => clearTimeout(id)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
    } catch {
      setState('failed') // the number is selectable text, so a manual copy still works
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={`Salin ${what}`}
        className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-sm border-[1.5px] px-3 text-body-sm font-semibold transition-colors duration-200 ease-calm ${
          state === 'copied' ? 'border-transparent bg-success-soft text-success' : 'border-plum bg-transparent text-plum hover:bg-plum-soft'
        }`}
      >
        {state === 'copied' ? <Icon name="check" size={16} strokeWidth={1.6} /> : <CopyIcon size={16} />}
        {state === 'copied' ? 'Tersalin' : state === 'failed' ? 'Salin manual' : 'Salin'}
      </button>
      <span role="status" className="sr-only">
        {state === 'copied' ? `${what} tersalin` : state === 'failed' ? `${what} belum bisa disalin, salin manual` : ''}
      </span>
    </>
  )
}
