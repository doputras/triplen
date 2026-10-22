import localFont from 'next/font/local'

// Variable fonts from the TripleN design system (Fraunces keeps its SOFT and opsz axes).
export const fraunces = localFont({
  src: [
    { path: './fonts/Fraunces-Variable.woff2', weight: '100 900', style: 'normal' },
    { path: './fonts/Fraunces-Variable-Italic.woff2', weight: '100 900', style: 'italic' },
  ],
  variable: '--font-fraunces',
  display: 'swap',
})

export const jakarta = localFont({
  src: [
    { path: './fonts/PlusJakartaSans-Variable.woff2', weight: '200 800', style: 'normal' },
    { path: './fonts/PlusJakartaSans-Variable-Italic.woff2', weight: '200 800', style: 'italic' },
  ],
  variable: '--font-jakarta',
  display: 'swap',
})
