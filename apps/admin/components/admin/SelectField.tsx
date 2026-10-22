import { useId, type SelectHTMLAttributes } from 'react'
import { cx } from './cx'

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  options: { value: string; label: string }[]
  hint?: string
  error?: string
}

/** A native <select> styled like TextField (the ui library has none). */
export function SelectField({ label, options, hint, error, className, id, ...select }: SelectFieldProps) {
  const auto = useId()
  const fieldId = id ?? auto
  const messageId = `${fieldId}-msg`
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="mb-2 block text-label font-semibold text-ink">
        {label}
      </label>
      <select
        {...select}
        id={fieldId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className={cx(
          'min-h-11 w-full rounded-sm border-[1.5px] px-3 text-body text-ink transition-[border-color] duration-200 ease-calm focus-visible:border-plum',
          error ? 'border-danger bg-danger-soft' : 'border-line-strong bg-linen-raised enabled:hover:border-ink',
        )}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {(error || hint) && (
        <p id={messageId} className={cx('mt-2 text-body-sm', error ? 'font-medium text-danger' : 'text-ink-muted')}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}
