'use client'

import { useId, useState } from 'react'
import { cx } from './cx'
import { Icon } from './Icon'

export interface SizePickerProps {
  /** `available: false` shows the size struck through; it stays focusable but cannot be chosen. */
  sizes?: { size: string; available?: boolean }[]
  /** Controlled value. Leave undefined for an uncontrolled picker (use `defaultValue`). */
  value?: string | null
  defaultValue?: string
  onChange?: (size: string) => void
  onGuide?: () => void
  note?: string
  legend?: string
  name?: string
  className?: string
}

const DEFAULT_SIZES = ['S', 'M', 'L', 'XL', 'XXL'].map((size) => ({ size }))

export function SizePicker({
  sizes = DEFAULT_SIZES,
  value,
  defaultValue,
  onChange,
  onGuide,
  note,
  legend = 'Ukuran',
  name = 'size',
  className,
}: SizePickerProps) {
  const legendId = useId()
  const [inner, setInner] = useState<string | null>(defaultValue ?? null)
  const current = value === undefined ? inner : value

  function pick(size: string) {
    if (value === undefined) setInner(size)
    onChange?.(size)
  }

  return (
    <div className={className}>
      <div className="flex items-center justify-between">
        <span id={legendId} className="mb-2 block text-label font-semibold text-ink">
          {legend}
        </span>
        {onGuide && (
          <button
            type="button"
            onClick={onGuide}
            className="-my-3 inline-flex min-h-11 items-center gap-1 rounded-xs text-body-sm font-semibold text-plum underline underline-offset-[3px]"
          >
            <Icon name="ruler" size={18} />
            Panduan ukuran
          </button>
        )}
      </div>
      <div role="radiogroup" aria-labelledby={legendId} className="flex flex-wrap gap-2">
        {sizes.map(({ size, available }) => {
          const off = available === false
          const on = size === current
          return (
            <label
              key={size}
              className={cx(
                'relative inline-flex h-11 min-w-13 items-center justify-center overflow-hidden rounded-sm border px-3 text-label font-semibold tabular-nums',
                'transition-[background-color,color,border-color] duration-200 ease-calm has-focus-visible:shadow-focus',
                on && 'cursor-pointer border-plum bg-plum text-on-plum',
                !on && !off && 'cursor-pointer border-line-strong bg-linen-raised text-ink hover:border-ink',
                off && 'cursor-not-allowed border-line bg-linen-raised text-ink-muted',
              )}
            >
              {/* Native radio: arrow keys and form posting for free. A sold-out size is focusable but never becomes checked. */}
              <input
                type="radio"
                name={name}
                value={size}
                checked={on}
                aria-label={off ? `${size}, habis` : undefined}
                aria-disabled={off || undefined}
                onChange={() => !off && pick(size)}
                className="absolute inset-0 m-0 cursor-[inherit] opacity-0"
              />
              <span>{size}</span>
              {off && (
                <svg aria-hidden="true" className="absolute inset-0 size-full text-line-strong" viewBox="0 0 10 10" preserveAspectRatio="none">
                  <path d="M0 10L10 0" stroke="currentColor" strokeWidth="0.3" />
                </svg>
              )}
            </label>
          )
        })}
      </div>
      {note && <p className="mt-2 text-body-sm text-ink-muted">{note}</p>}
    </div>
  )
}
