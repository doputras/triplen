'use client'

import { useState } from 'react'
import { cx } from './cx'
import { Icon } from './Icon'

export interface QuantityStepperProps {
  /** Controlled value. Leave undefined for an uncontrolled stepper (use `defaultValue`). */
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  onChange?: (n: number) => void
  label?: string
  className?: string
}

const BTN =
  'inline-flex size-11 items-center justify-center rounded-sm text-ink disabled:cursor-not-allowed disabled:text-line-strong'

export function QuantityStepper({
  value,
  defaultValue,
  min = 1,
  max = 10,
  onChange,
  label = 'Jumlah',
  className,
}: QuantityStepperProps) {
  const [inner, setInner] = useState(defaultValue ?? min)
  const current = value ?? inner

  function set(n: number) {
    const next = Math.max(min, Math.min(max, n))
    if (value === undefined) setInner(next)
    onChange?.(next)
  }

  return (
    <div
      role="group"
      aria-label={label}
      className={cx('inline-flex items-center rounded-sm bg-linen-raised inset-ring-[1.5px] inset-ring-line-strong', className)}
    >
      <button type="button" className={BTN} aria-label="Kurangi" disabled={current <= min} onClick={() => set(current - 1)}>
        <Icon name="minus" size={18} />
      </button>
      <output aria-live="polite" className="min-w-8 text-center font-semibold tabular-nums">
        {current}
      </output>
      <button type="button" className={BTN} aria-label="Tambah" disabled={current >= max} onClick={() => set(current + 1)}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  )
}
