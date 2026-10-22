import { Button, Logo, SplitHeadline } from '@triplen/ui'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] flex-col items-center justify-center gap-5 px-6 py-16 text-center">
      <Logo variant="mark" ink="gold" height={64} alt="TripleN" />
      <SplitHeadline as="h1" bold="Tidak" italic="ketemu." size="md" />
      <p className="m-0 max-w-[30em] text-body-lg text-ink-muted">
        Alamat yang kamu buka mungkin sudah berpindah, atau ada huruf yang terselip. Kembali ke beranda, atau lihat semua set.
      </p>
      <div className="mt-2 flex flex-wrap justify-center gap-3">
        <Button href="/" size="lg">
          Ke beranda
        </Button>
        <Button href="/koleksi" variant="secondary" size="lg">
          Lihat koleksi
        </Button>
      </div>
    </main>
  )
}
