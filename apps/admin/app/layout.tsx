import type { Metadata } from 'next'
import { fraunces, jakarta } from './fonts'
import './globals.css'

export const metadata: Metadata = {
  title: { default: 'TripleN Studio', template: '%s · TripleN Studio' },
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${fraunces.variable} ${jakarta.variable}`}>
      <body>{children}</body>
    </html>
  )
}
