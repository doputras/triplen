import 'server-only'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export type SupabaseEnv = { url: string; anonKey: string }

/**
 * Supabase Auth settings for staff sign-in.
 * Returns null when NEXT_PUBLIC_SUPABASE_URL is empty outside production (the dev-owner fallback).
 * Production without config throws: auth fails closed instead of letting everyone in.
 * The one exception is the static demo build (TRIPLEN_DEMO=1, scripts/admin-demo.mjs), honoured only while DATABASE_URL
 * points at localhost: sample data, never a real store.
 */
export function supabaseEnv(): SupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url) {
    const demo = process.env.TRIPLEN_DEMO === '1' && /@(localhost|127\.0\.0\.1):\d+\//.test(process.env.DATABASE_URL ?? '')
    if (process.env.NODE_ENV === 'production' && !demo) {
      throw new Error('NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY must be set in production.')
    }
    return null
  }
  if (!anonKey) throw new Error('NEXT_PUBLIC_SUPABASE_ANON_KEY is not set.')
  return { url, anonKey }
}

/** Supabase client for server components, server actions and route handlers (session lives in cookies). */
export async function createServerSupabase() {
  const env = supabaseEnv()
  if (!env) throw new Error('Supabase is not configured.')
  const store = await cookies()
  return createServerClient(env.url, env.anonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options)
        } catch {
          // Called from a server component, which cannot set cookies: proxy.ts refreshes the session instead.
        }
      },
    },
  })
}
