'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { createServerSupabase, supabaseEnv } from '@/lib/supabase'
import { safeNext } from './safe-next'

export type LoginState = { error: string } | null

const credentials = z.object({ email: z.email(), password: z.string().min(1) })

export async function signIn(_: LoginState, formData: FormData): Promise<LoginState> {
  if (!supabaseEnv()) redirect('/')
  const parsed = credentials.safeParse({ email: formData.get('email'), password: formData.get('password') })
  if (!parsed.success) return { error: 'Isi email dan kata sandi dengan lengkap.' }

  const supabase = await createServerSupabase()
  const { error } = await supabase.auth.signInWithPassword({ email: parsed.data.email.trim(), password: parsed.data.password })
  // One message for every failure, so the form never reveals which emails have accounts.
  if (error) return { error: 'Email atau kata sandi belum tepat. Coba lagi.' }

  redirect(safeNext(String(formData.get('next') ?? '')))
}
