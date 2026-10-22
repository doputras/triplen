import { useId, type InputHTMLAttributes, type ReactNode } from 'react'
import { cx } from './cx'
import { Icon } from './Icon'

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string
  /** Rendered beside the input, e.g. a Button ("Pakai" for a voucher code). */
  action?: ReactNode
}

export function TextField({ label, hint, error, action, className, id, ...input }: TextFieldProps) {
  const auto = useId()
  const fieldId = id ?? auto
  const messageId = `${fieldId}-msg`
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="mb-2 block text-label font-semibold text-ink">
        {label}
      </label>
      <div className="flex gap-2">
        <input
          {...input}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? messageId : undefined}
          className={cx(
            'min-h-11 min-w-0 flex-1 rounded-sm border-[1.5px] px-3 text-body text-ink placeholder:text-ink-muted',
            'transition-[border-color] duration-200 ease-calm focus-visible:border-plum',
            'disabled:cursor-not-allowed disabled:border-line disabled:bg-oat disabled:text-ink-muted',
            error ? 'border-danger bg-danger-soft' : 'border-line-strong bg-linen-raised enabled:hover:border-ink',
          )}
        />
        {action}
      </div>
      {error ? (
        <p id={messageId} className="mt-2 flex items-center gap-1 text-body-sm font-medium text-danger">
          <Icon name="info" size={16} />
          {error}
        </p>
      ) : hint ? (
        <p id={messageId} className="mt-2 text-body-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}
