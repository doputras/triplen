import type { ReactNode } from 'react'

// Glyphs the checkout designs use that @triplen/ui's Icon set doesn't have yet (paths copied from the designs).
function Glyph({ size = 20, children }: { size?: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="inline-block shrink-0 align-middle"
    >
      {children}
    </svg>
  )
}

type P = { size?: number }

export const ChevronLeftIcon = (p: P) => (
  <Glyph {...p}>
    <path d="M15 6l-6 6 6 6" />
  </Glyph>
)
export const ArrowRightIcon = (p: P) => (
  <Glyph {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Glyph>
)
export const LockIcon = (p: P) => (
  <Glyph {...p}>
    <rect x="5" y="10" width="14" height="10" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
  </Glyph>
)
export const ClockIcon = (p: P) => (
  <Glyph {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Glyph>
)
export const CopyIcon = (p: P) => (
  <Glyph {...p}>
    <rect x="8" y="8" width="12" height="12" rx="2" />
    <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
  </Glyph>
)
export const DownloadIcon = (p: P) => (
  <Glyph {...p}>
    <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
  </Glyph>
)
export const RefreshIcon = (p: P) => (
  <Glyph {...p}>
    <path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3" />
    <path d="M18 3v4h-4M6 21v-4h4" />
  </Glyph>
)
export const ShieldIcon = (p: P) => (
  <Glyph {...p}>
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z" />
    <path d="M9 12l2 2 4-4" />
  </Glyph>
)
export const AlertIcon = (p: P) => (
  <Glyph {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7.5v5.5M12 16.5h.01" />
  </Glyph>
)
