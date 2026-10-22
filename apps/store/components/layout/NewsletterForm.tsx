'use client'

import { useState } from 'react'
import { InlineMessage } from '@triplen/ui'

export function NewsletterForm() {
  const [sent, setSent] = useState(false)

  if (sent) {
    return (
      <InlineMessage tone="success">Terima kasih. Kami akan mulai mengirim setelah daftar email dibuka.</InlineMessage>
    )
  }
  return (
    <form
      className="flex gap-2"
      // ponytail: no email list yet, so nothing is stored and the copy says so. Wire this to the CRM when the list opens.
      onSubmit={(e) => {
        e.preventDefault()
        setSent(true)
      }}
    >
      <label htmlFor="newsletter-email" className="sr-only">
        Email
      </label>
      <input
        id="newsletter-email"
        type="email"
        required
        autoComplete="email"
        placeholder="Email kamu"
        className="h-12 min-w-0 flex-1 rounded-sm border-[1.5px] border-on-plum-deep/50 bg-transparent px-3.5 text-body text-on-plum-deep placeholder:text-on-plum-deep/70"
      />
      <button
        type="submit"
        className="h-12 rounded-sm bg-on-plum-deep px-[18px] text-label font-semibold text-plum-deep transition-opacity duration-200 ease-calm hover:opacity-90"
      >
        Daftar
      </button>
    </form>
  )
}
