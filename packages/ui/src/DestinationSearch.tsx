'use client'

import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { cx } from './cx'

/** A shipping destination (kecamatan level), as the courier-rate service names it. */
export type DestinationOption = { id: string; label: string; district: string; city: string; province: string; postalCode: string }
export type DestinationSearchResult = { ok: true; results: DestinationOption[] } | { ok: false; message: string }

export interface DestinationSearchProps {
  label: string
  hint?: string
  placeholder?: string
  /** Looks destinations up (a server action). Called after a 300 ms pause, from 3 characters. */
  search: (query: string) => Promise<DestinationSearchResult>
  onPick: (destination: DestinationOption) => void
  /** Shown in the field at first, e.g. the destination picked earlier. */
  defaultValue?: string
  className?: string
}

export const destinationText = (d: Pick<DestinationOption, 'district' | 'city' | 'province' | 'postalCode'>) => `${d.district}, ${d.city}, ${d.province} ${d.postalCode}`

/**
 * Kecamatan / postal code search: an ARIA 1.2 combobox with a listbox popup. Arrow keys move through the results,
 * Enter picks, Escape closes. It never submits anything itself: the form keeps its own address fields.
 */
export function DestinationSearch({ label, hint, placeholder, search, onPick, defaultValue = '', className }: DestinationSearchProps) {
  const id = useId()
  const [query, setQuery] = useState(defaultValue)
  const [results, setResults] = useState<DestinationOption[]>([])
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const latest = useRef(0) // only the newest search may update the list

  useEffect(() => () => clearTimeout(timer.current), [])

  function type(value: string) {
    setQuery(value)
    setOpen(true)
    clearTimeout(timer.current)
    const q = value.trim()
    const n = ++latest.current
    if (q.length < 3) {
      setResults([])
      setStatus('idle')
      return
    }
    setStatus('loading')
    timer.current = setTimeout(async () => {
      const r = await search(q).catch((): DestinationSearchResult => ({ ok: false, message: 'Pencarian alamat gagal. Coba lagi sebentar.' }))
      if (n !== latest.current) return
      if (r.ok) {
        setResults(r.results)
        setActive(r.results.length ? 0 : -1)
        setStatus('done')
      } else {
        setResults([])
        setMessage(r.message)
        setStatus('error')
      }
    }, 300)
  }

  function pick(d: DestinationOption) {
    latest.current++
    setQuery(destinationText(d))
    setResults([])
    setStatus('idle')
    setOpen(false)
    onPick(d)
  }

  const listed = open && results.length > 0

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault()
      setOpen(true)
      setActive((i) => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp' && listed) {
      e.preventDefault()
      setActive((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter' && listed && active >= 0) {
      e.preventDefault() // pick, don't submit the form
      pick(results[active])
    } else if (e.key === 'Escape' && listed) {
      e.preventDefault()
      setOpen(false)
    }
  }

  const note =
    status === 'loading'
      ? 'Mencari…'
      : status === 'error'
        ? message
        : status === 'done' && results.length === 0
          ? 'Tidak ditemukan. Coba nama kecamatan atau kode pos yang lain.'
          : hint

  return (
    <div className={cx('relative', className)}>
      <label id={`${id}-label`} htmlFor={id} className="mb-2 block text-label font-semibold text-ink">
        {label}
      </label>
      <input
        id={id}
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={listed}
        aria-controls={`${id}-list`}
        aria-activedescendant={listed && active >= 0 ? `${id}-${active}` : undefined}
        aria-describedby={note ? `${id}-note` : undefined}
        autoComplete="off"
        inputMode="search"
        placeholder={placeholder}
        value={query}
        onChange={(e) => type(e.target.value)}
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className="min-h-11 w-full min-w-0 rounded-sm border-[1.5px] border-line-strong bg-linen-raised px-3 text-body text-ink transition-[border-color] duration-200 ease-calm placeholder:text-ink-muted hover:border-ink focus-visible:border-plum"
      />
      <ul
        id={`${id}-list`}
        role="listbox"
        aria-labelledby={`${id}-label`}
        hidden={!listed}
        className="absolute inset-x-0 z-30 m-0 mt-1 max-h-72 list-none overflow-auto rounded-sm border border-line-strong bg-linen-raised p-1 shadow-float"
      >
        {results.map((d, i) => (
          <li
            key={d.id}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === active}
            // mousedown would blur the input (closing the list) before the click lands
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => pick(d)}
            className={cx('cursor-pointer rounded-xs px-3 py-2.5 text-body-sm', i === active && 'bg-oat')}
          >
            <span className="block font-semibold text-ink">
              {d.district}, {d.city}
            </span>
            <span className="block text-ink-muted">
              {d.province} {d.postalCode}
            </span>
          </li>
        ))}
      </ul>
      {note && (
        <p id={`${id}-note`} aria-live="polite" className={cx('mt-2 text-body-sm', status === 'error' ? 'font-medium text-danger' : 'text-ink-muted')}>
          {note}
        </p>
      )}
    </div>
  )
}
