import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { THEME_COOKIE, parseTheme } from '@/lib/theme'
import { fraunces, jakarta } from './fonts'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(process.env.STORE_URL ?? 'http://localhost:3000'),
  title: { default: 'TripleN · Piyama katun, dijahit di Bandung', template: '%s · TripleN' },
  description: 'Set piyama dan loungewear TripleN. Dijahit di Bandung dalam jumlah kecil, dijual sebagai satu set lengkap.',
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Read server-side so Night paints on the first byte, with no flash of Day.
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value)
  return (
    <html lang="id" data-theme={theme} className={`${fraunces.variable} ${jakarta.variable}`}>
      <body>{children}</body>
    </html>
  )
}
