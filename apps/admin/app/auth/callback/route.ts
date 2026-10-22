import { NextResponse, type NextRequest } from 'next/server'
import { safeNext } from '@/app/login/safe-next'
import { createServerSupabase, supabaseEnv } from '@/lib/supabase'

// Supabase redirects here with ?code=... (invite and magic links). Exchange it for a session cookie.
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl
  const code = searchParams.get('code')
  if (supabaseEnv() && code) {
    const supabase = await createServerSupabase()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) return NextResponse.redirect(new URL(safeNext(searchParams.get('next')), request.url))
  }
  return NextResponse.redirect(new URL('/login?error=callback', request.url))
}
