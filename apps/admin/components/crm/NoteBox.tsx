'use client'

import { useId, useState } from 'react'

/**
 * "Catatan tim". ponytail: the draft lives in this tab only; saving needs a server action on customers.notes
 * (and a notes history if the team wants more than one line). The hint says so once the text changes.
 */
export function NoteBox({ initial }: { initial: string }) {
  const id = useId()
  const [text, setText] = useState(initial)
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-body-sm font-semibold">
        Catatan tim
      </label>
      <textarea
        id={id}
        rows={2}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="resize-y rounded-sm border-[1.5px] border-line-strong bg-linen-raised px-3 py-2.5 text-body-sm text-ink transition-[border-color] duration-200 ease-calm hover:border-ink focus-visible:border-plum"
      />
      {text !== initial && <p className="m-0 text-caption text-ink-muted">Catatan ini baru ada di layar ini. Menyimpannya ke profil menyusul.</p>}
    </div>
  )
}
