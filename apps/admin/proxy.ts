import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { supabaseEnv } from '@/lib/supabase'

// Refreshes the Supabase session cookie and sends signed-out visitors to /login.
// With no Supabase config (development) it lets everything through; production without config throws (fails closed).
export async function proxy(request: NextRequest) {
  const env = supabaseEnv()
  if (!env) return NextResponse.next()

  let response = NextResponse.next({ request })
  const supabase = createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        for (const { name, value } of list) request.cookies.set(name, value)
        response = NextResponse.next({ request })
        for (const { name, value, options } of list) response.cookies.set(name, value, options)
      },
    },
  })

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (user) return response

  const url = request.nextUrl.clone()
  const back = request.nextUrl.pathname + request.nextUrl.search
  url.pathname = '/login'
  url.search = back === '/' ? '' : `?next=${encodeURIComponent(back)}`
  return NextResponse.redirect(url)
}

export const config = {
  // Not _next, static files (anything with a dot), /login or /auth.
  matcher: ['/((?!_next/|login|auth|.*\\..*).*)'],
}
