'use server'

import { redirect } from 'next/navigation'
import { createServerSupabase, supabaseEnv } from '@/lib/supabase'

export async function signOut() {
  if (supabaseEnv()) {
    const supabase = await createServerSupabase()
    await supabase.auth.signOut()
    redirect('/login')
  }
  redirect('/')
}
