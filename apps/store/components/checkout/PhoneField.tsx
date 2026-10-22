import { useId } from 'react'
import { Icon } from '@triplen/ui'

/**
 * WhatsApp number with a fixed "+62" in front, the checkout's primary contact. TextField has no prefix slot,
 * so this mirrors its input styling; the prefix sits inside the input's own border so the focus ring wraps both.
 */
export function PhoneField({ defaultValue, error, hint }: { defaultValue: string; error?: string; hint: string }) {
  const id = useId()
  const messageId = `${id}-msg`
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-label font-semibold text-ink">
        Nomor WhatsApp<span className="sr-only"> (awalan +62 sudah terisi)</span>
      </label>
      <div className="relative">
        <span
          aria-hidden="true"
          className="absolute inset-y-[1.5px] left-[1.5px] flex items-center rounded-l-[2px] border-r border-line bg-oat px-3 text-body text-ink tabular-nums"
        >
          +62
        </span>
        <input
          id={id}
          name="whatsapp"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          required
          defaultValue={defaultValue}
          aria-invalid={error ? true : undefined}
          aria-describedby={messageId}
          className={`min-h-11 w-full min-w-0 rounded-sm border-[1.5px] pr-3 pl-[66px] text-body text-ink tabular-nums transition-[border-color] duration-200 ease-calm focus-visible:border-plum ${
            error ? 'border-danger bg-danger-soft' : 'border-line-strong bg-linen-raised hover:border-ink'
          }`}
        />
      </div>
      {error ? (
        <p id={messageId} className="mt-2 flex items-center gap-1 text-body-sm font-medium text-danger">
          <Icon name="info" size={16} />
          {error}
        </p>
      ) : (
        <p id={messageId} className="mt-2 text-body-sm text-ink-muted">
          {hint}
        </p>
      )}
    </div>
  )
}
