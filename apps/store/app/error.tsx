'use client'

import { Button, Logo, SplitHeadline } from '@triplen/ui'

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <Logo variant="mark" ink="gold" height={64} alt="TripleN" />
      <SplitHeadline as="h1" bold="Sebentar" italic="ya." size="md" />
      <p className="m-0 max-w-[30em] text-body-lg text-ink-muted">
        Halaman ini belum bisa dimuat. Coba lagi sebentar, atau kembali ke beranda.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={() => retry()}>
          Coba lagi
        </Button>
        <Button href="/" variant="secondary" size="lg">
          Ke beranda
        </Button>
      </div>
    </main>
  )
}
