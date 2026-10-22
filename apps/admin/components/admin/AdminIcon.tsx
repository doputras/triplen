import type { ReactNode } from 'react'
import { cx } from './cx'

// Admin line icons, drawn on the same 24px / 1.5px grid as @triplen/ui's Icon (paths from the AdminNav design).
const ICONS = {
  overview: <path d="M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z" />,
  orders: <path d="M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 0 1 6 0v2" />,
  products: <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  crm: <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c1-4 4-6 7-6s6 2 7 6M17 11a3 3 0 1 0 0-6M22 21c-.6-2.8-2.2-4.6-4.5-5.4" />,
  leads: <path d="M4 5h16l-6 7v6l-4 2v-8z" />,
  marketing: <path d="M3 11v2a1 1 0 0 0 1 1h3l6 5V5L7 10H4a1 1 0 0 0-1 1zM17 8a5 5 0 0 1 0 8" />,
  finance: <path d="M3 7h18v12H3zM3 11h18M7 15h3" />,
  accounting: <path d="M6 3h10l4 4v14H6zM16 3v4h4M9 12h8M9 16h8M9 8h4" />,
  'package-alert': <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 9v4M12 16h.01" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  chat: <path d="M4 5h16v11H9l-5 4z" />,
  receipt: <path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />,
  truck: (
    <>
      <path d="M3 6.5h11v10H3z" />
      <path d="M14 9.5h3.8l3.2 3.6v3.4h-7" />
      <circle cx="7" cy="17.5" r="1.7" />
      <circle cx="17.5" cy="17.5" r="1.7" />
    </>
  ),
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  more: (
    <>
      <circle cx="5" cy="12" r="1" />
      <circle cx="12" cy="12" r="1" />
      <circle cx="19" cy="12" r="1" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6" />
      <path d="M20 20l-4.5-4.5" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h10" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  logout: <path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />,
  check: <path d="M5 12.5l4.5 4.5L19 7" />,
  alert: <path d="M12 7v6M12 17h.01" />,
  'chevron-down': <path d="M6 9l6 6 6-6" />,
  'arrow-left': <path d="M19 12H5M11 6l-6 6 6 6" />,
  external: <path d="M7 17L17 7M9 7h8v8" />,
} satisfies Record<string, ReactNode>

export type AdminIconName = keyof typeof ICONS

export function AdminIcon({ name, size = 18, strokeWidth = 1.5, className }: { name: AdminIconName; size?: number; strokeWidth?: number; className?: string }) {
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
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[name]}
    </svg>
  )
}
