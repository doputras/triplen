import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { Button, InlineMessage, Logo } from '@triplen/ui'
import { currentStaff } from '@/lib/auth'
import { supabaseEnv } from '@/lib/supabase'
import { LoginForm } from './LoginForm'
import { safeNext } from './safe-next'

export const metadata: Metadata = { title: 'Masuk' }

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams
  const next = safeNext(sp.next)
  const devMode = !supabaseEnv()
  // Development without Supabase has nothing to sign in to: the page explains that instead of redirecting.
  if (!devMode && (await currentStaff())) redirect(next)

  return (
    <main className="flex min-h-screen items-center justify-center bg-linen px-4 py-10">
      <div className="w-full max-w-sm rounded-md border border-line bg-linen-raised p-8">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <Logo variant="mark" ink="gold" height={48} alt="" loading="eager" />
          <div>
            <h1 className="serif text-heading-2 font-[420]">TripleN Studio</h1>
            <p className="mt-1 text-body-sm text-ink-muted">Masuk dengan akun staf kamu.</p>
          </div>
        </div>
        {devMode ? (
          <div className="flex flex-col gap-4">
            <InlineMessage tone="info" title="Mode pengembangan">
              Supabase belum diatur, jadi kamu otomatis masuk sebagai Dev Owner.
            </InlineMessage>
            <Button href={next} full>
              Buka Studio
            </Button>
          </div>
        ) : (
          <LoginForm next={next} notice={sp.error ? 'Tautan masuk tidak berlaku lagi. Masuk dengan email dan kata sandi.' : undefined} />
        )}
        <p className="mt-6 text-center text-caption text-ink-muted">Akun staf dibuat lewat undangan. Belum punya? Minta pemilik toko mengundangmu.</p>
      </div>
    </main>
  )
}
