'use client'

import { useId, useOptimistic, useState, useTransition } from 'react'
import { Icon, InlineMessage } from '@triplen/ui'
import { setBagGift } from '@/app/actions/bag'

const MAX = 200

export function GiftWrap({ giftWrap, message }: { giftWrap: boolean; message: string | null }) {
  const id = useId()
  const [on, setOn] = useOptimistic(giftWrap)
  const [text, setText] = useState(message ?? '')
  const [pending, start] = useTransition()
  const [error, setError] = useState<string | null>(null)

  function save(nextOn: boolean, nextText: string) {
    setError(null)
    start(async () => {
      setOn(nextOn)
      const r = await setBagGift(nextOn, nextText)
      if (!r.ok) setError(r.message)
    })
  }

  function toggle() {
    if (on) setText('')
    save(!on, on ? '' : text)
  }

  return (
    <div className="flex flex-col gap-3">
      <button
        type="button"
        aria-pressed={on}
        onClick={toggle}
        className={`flex items-center gap-3.5 rounded-md text-left text-ink transition-[background-color,border-color] duration-200 ease-calm ${
          on ? 'border-2 border-plum bg-plum-soft px-[15px] py-[13px]' : 'border border-line bg-linen-raised px-4 py-3.5'
        }`}
      >
        <span
          aria-hidden="true"
          className={`flex size-[22px] shrink-0 items-center justify-center rounded-sm ${on ? 'bg-plum text-on-plum' : 'border-[1.5px] border-line-strong'}`}
        >
          {on && <Icon name="check" size={14} strokeWidth={2.4} />}
        </span>
        <span className="flex-1">
          <span className="block text-label font-semibold">Bungkus sebagai hadiah</span>
          <span className="block text-body-sm text-ink-muted">Kotak plum, pita ric-rac, kartu tulisan tangan. Gratis.</span>
        </span>
        <Icon name="sparkle" size={22} className="text-gold" />
      </button>

      {on && (
        <div className="flex flex-col gap-2">
          <label htmlFor={id} className="text-label font-semibold text-ink">
            Pesan di kartu
          </label>
          <textarea
            id={id}
            rows={3}
            maxLength={MAX}
            value={text}
            placeholder="Contoh: Selamat tidur nyenyak, Ma."
            aria-describedby={`${id}-count`}
            onChange={(e) => setText(e.target.value)}
            onBlur={() => text.trim() !== (message ?? '').trim() && save(true, text)}
            className="serif resize-none rounded-sm border-[1.5px] border-line-strong bg-linen-raised px-3.5 py-3 text-[16px] leading-6 text-ink italic placeholder:text-ink-muted enabled:hover:border-ink focus-visible:border-plum"
          />
          <p id={`${id}-count`} className="m-0 flex justify-between gap-3 text-caption text-ink-muted">
            <span role="status">{pending ? 'Menyimpan…' : ''}</span>
            <span className="tabular-nums">
              {text.length}/{MAX}
            </span>
          </p>
        </div>
      )}
      {error && <InlineMessage tone="danger">{error}</InlineMessage>}
    </div>
  )
}
