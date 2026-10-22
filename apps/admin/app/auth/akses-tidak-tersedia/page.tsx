import type { Metadata } from 'next'
import { Button, Logo } from '@triplen/ui'
import { supabaseEnv } from '@/lib/supabase'
import { signOut } from '../actions'

export const metadata: Metadata = { title: 'Akses tidak tersedia' }

export default function AccessUnavailablePage() {
  const signedInViaSupabase = Boolean(supabaseEnv())
  return (
    <main className="flex min-h-screen items-center justify-center bg-linen px-4 py-10">
      <div className="w-full max-w-sm rounded-md border border-line bg-linen-raised p-8 text-center">
        <Logo variant="mark" ink="gold" height={48} alt="" loading="eager" className="mx-auto block" />
        <h1 className="serif mt-4 text-heading-2 font-[420]">Akses tidak tersedia</h1>
        <p className="mt-2 text-body-sm text-ink-muted">
          Akunmu belum punya izin untuk halaman ini. Kalau menurutmu ini keliru, minta pemilik toko memeriksa perannya.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          <Button href="/" variant="secondary" full>
            Kembali ke Ringkasan
          </Button>
          {signedInViaSupabase && (
            <form action={signOut}>
              <Button type="submit" variant="quiet" full>
                Keluar
              </Button>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
