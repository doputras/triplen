import { AdminIcon } from './AdminIcon'

/** A GET search form: submits ?q=... to `action`. `keep` carries other filters (status) along. Works without JS. */
export function SearchBox({
  action,
  label,
  placeholder,
  defaultValue,
  keep,
  name = 'q',
}: {
  action: string
  label: string
  placeholder?: string
  defaultValue?: string
  keep?: Record<string, string | undefined>
  name?: string
}) {
  return (
    <form action={action} role="search" className="relative min-w-60">
      {Object.entries(keep ?? {}).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}
      <label htmlFor={`search-${name}`} className="sr-only">
        {label}
      </label>
      <AdminIcon name="search" size={16} strokeWidth={1.6} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted" />
      <input
        id={`search-${name}`}
        type="search"
        name={name}
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        className="min-h-11 w-full rounded-sm border-[1.5px] border-line-strong bg-linen-raised pr-3 pl-9 text-body-sm text-ink transition-[border-color] duration-200 ease-calm placeholder:text-ink-muted enabled:hover:border-ink focus-visible:border-plum"
      />
    </form>
  )
}
