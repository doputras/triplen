import type { ReactNode } from 'react'
import { cx } from './cx'

const ICONS = {
  bag: (
    <>
      <path d="M5.5 8h13l-1 12h-11z" />
      <path d="M9 10V7a3 3 0 0 1 6 0v3" />
    </>
  ),
  heart: <path d="M12 19.5s-7-4.3-7-9.6A3.9 3.9 0 0 1 12 7.6a3.9 3.9 0 0 1 7 2.3c0 5.3-7 9.6-7 9.6z" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.6-4.6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c1.3-3.6 4-5.3 7-5.3s5.7 1.7 7 5.3" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  'chevron-down': <path d="M6 9.5l6 6 6-6" />,
  'chevron-right': <path d="M9.5 6l6 6-6 6" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5" />
      <path d="M12 7.6v.2" />
    </>
  ),
  truck: (
    <>
      <path d="M3 6.5h11v10H3z" />
      <path d="M14 9.5h3.8l3.2 3.6v3.4h-7" />
      <circle cx="7" cy="17.5" r="1.7" />
      <circle cx="17.5" cy="17.5" r="1.7" />
    </>
  ),
  return: (
    <>
      <path d="M9 5.5L5 9.5l4 4" />
      <path d="M5 9.5h9.5a4.75 4.75 0 0 1 0 9.5H10" />
    </>
  ),
  ruler: (
    <>
      <path d="M3.5 15.5L15.5 3.5l5 5-12 12z" />
      <path d="M7.5 11.5l2 2M10.5 8.5l2 2M13.5 5.5l2 2" />
    </>
  ),
  chat: <path d="M4.5 19.5l1.2-3.6A7.8 7.8 0 1 1 8.4 18.6z" />,
  moon: <path d="M19.5 14.6A8 8 0 1 1 9.4 4.5a6.4 6.4 0 0 0 10.1 10.1z" />,
  sparkle: (
    <path d="M12 3.5c.7 4.3 2.9 6.6 7.2 7.3-4.3.7-6.5 3-7.2 7.3-.7-4.3-2.9-6.6-7.2-7.3 4.3-.7 6.5-3 7.2-7.3z" />
  ),
  'care-wash-30': (
    <>
      <path d="M3 8.5l2 10.5h14l2-10.5" />
      <path d="M3 8.5c1.5 1.4 3 1.4 4.5 0s3-1.4 4.5 0 3 1.4 4.5 0 3-1.4 4.5 0" />
      <circle cx="12" cy="14.5" r=".9" fill="currentColor" />
    </>
  ),
  'care-no-bleach': (
    <>
      <path d="M12 4.5l8.5 14.5h-17z" />
      <path d="M6 8.5l12 12M18 8.5L6 20.5" />
    </>
  ),
  'care-iron-low': (
    <>
      <path d="M3 17.5h18l-1.6-5a3 3 0 0 0-2.9-2.1H7.5" />
      <path d="M7.5 10.4V8h-3" />
      <circle cx="12" cy="14.6" r=".9" fill="currentColor" />
    </>
  ),
  'care-no-tumble': (
    <>
      <path d="M4.5 4.5h15v15h-15z" />
      <circle cx="12" cy="12" r="4.6" />
      <path d="M4.5 4.5l15 15M19.5 4.5l-15 15" />
    </>
  ),
  'care-line-dry': (
    <>
      <path d="M4.5 4.5h15v15h-15z" />
      <path d="M12 8v8" />
    </>
  ),
  'care-no-dryclean': (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M5.5 5.5l13 13M18.5 5.5l-13 13" />
    </>
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

export const ICON_NAMES = Object.keys(ICONS) as IconName[]

export interface IconProps {
  name: IconName
  size?: number
  /** Gives the icon role="img" and an accessible name; without it the icon is hidden from assistive tech. */
  label?: string
  strokeWidth?: number
  className?: string
}

export function Icon({ name, size = 24, label, strokeWidth = 1.5, className }: IconProps) {
  return (
    <svg
      className={cx('inline-block shrink-0 align-middle', className)}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
    >
      {label ? <title>{label}</title> : null}
      {ICONS[name]}
    </svg>
  )
}
