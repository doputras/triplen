'use client'

import { useEffect, useState } from 'react'
import { Button } from '@triplen/ui'

/** Copies the customer's order-status link, for a customer who lost the tab: send it over WhatsApp. */
export function CopyCustomerLink({ url }: { url: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    if (state === 'idle') return
    const id = setTimeout(() => setState('idle'), 2500)
    return () => clearTimeout(id)
  }, [state])

  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setState('copied')
    } catch {
      setState('failed')
    }
  }

  return (
    <div>
      <Button variant="secondary" size="sm" icon={state === 'copied' ? 'check' : undefined} onClick={copy}>
        {state === 'copied' ? 'Tautan tersalin' : 'Salin tautan pelanggan'}
      </Button>
      <span role="status" className="sr-only">
        {state === 'copied' ? 'Tautan pelanggan tersalin' : state === 'failed' ? 'Tautan belum bisa disalin' : ''}
      </span>
      {state === 'failed' && <p className="m-0 mt-1 text-caption text-danger">Browser menolak menyalin. Muat ulang halaman, lalu coba lagi.</p>}
    </div>
  )
}
