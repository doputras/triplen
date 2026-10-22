import Link from 'next/link'
import type { ButtonHTMLAttributes, ComponentProps } from 'react'
import { cx } from './cx'
import { Icon, type IconName } from './Icon'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'quiet'
  size?: 'sm' | 'md' | 'lg'
  icon?: IconName
  iconAfter?: IconName
  full?: boolean
  /** Renders a next/link instead of a <button>. Ignored while disabled. */
  href?: string
  /** Link only. For a new tab give rel="noopener noreferrer" too. */
  target?: string
  rel?: string
}

// Every size is at least 44px tall; sm differs only in padding and type size.
const SIZE = {
  sm: 'min-h-11 text-body-sm',
  md: 'min-h-11 text-label',
  lg: 'min-h-13 text-body',
}
const PAD = { sm: 'px-3', md: 'px-5', lg: 'px-6' }

const VARIANT = {
  // The inset cream "piping" line; hover swaps the band to plum-deep so it stays one colour.
  // Focus is the global outline ring, which doesn't collide with the piping box-shadow.
  primary: 'border-transparent bg-plum text-on-plum enabled:hover:bg-plum-deep enabled:hover:text-on-plum-deep',
  secondary: 'border-line-strong text-ink enabled:hover:border-ink enabled:hover:bg-linen-raised',
  quiet: 'border-transparent text-ink enabled:hover:bg-oat',
}

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  iconAfter,
  full,
  href,
  className,
  children,
  type,
  ...rest
}: ButtonProps) {
  const iconOnly = !children
  const piped = variant === 'primary' && size !== 'sm' && !iconOnly && !rest.disabled
  const cls = cx(
    'relative inline-flex items-center justify-center gap-2 rounded-sm border-[1.5px] font-semibold tracking-[.01em] no-underline',
    'transition-[background-color,color,border-color,transform] duration-200 ease-calm active:translate-y-px',
    'disabled:cursor-not-allowed disabled:border-transparent disabled:bg-oat disabled:text-ink-muted',
    SIZE[size],
    iconOnly ? 'w-11' : PAD[size],
    VARIANT[variant],
    piped && 'shadow-piping enabled:hover:shadow-piping-deep',
    full && 'w-full',
    className,
  )
  const iconSize = size === 'sm' ? 18 : 20
  const content = (
    <>
      {icon && <Icon name={icon} size={iconSize} />}
      {children && <span className={variant === 'quiet' ? 'underline decoration-line-strong underline-offset-4' : undefined}>{children}</span>}
      {iconAfter && <Icon name={iconAfter} size={iconSize} />}
    </>
  )

  if (href && !rest.disabled) {
    // ponytail: button-only attributes (form, value...) are simply not used on links.
    return (
      <Link href={href} className={cls} {...(rest as unknown as Omit<ComponentProps<typeof Link>, 'href'>)}>
        {content}
      </Link>
    )
  }
  return (
    <button type={type ?? 'button'} className={cls} {...rest}>
      {content}
    </button>
  )
}
