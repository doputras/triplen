import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { connection } from 'next/server'
import { findStaffForAuthUser, type staffRole } from '@triplen/db'
import { createServerSupabase, supabaseEnv } from './supabase'

export type StaffRole = (typeof staffRole.enumValues)[number]
export type Staff = { id: string; email: string; name: string; role: StaffRole; dev: boolean }

/** Keuangan and Akuntansi (nav items and routes). */
export const FINANCE_ROLES = ['owner', 'admin', 'finance', 'accountant'] as const satisfies readonly StaffRole[]
/** Who may move orders along (kemas, kirim, selesai). */
export const FULFILMENT_ROLES = ['owner', 'admin', 'fulfillment', 'support', 'sales'] as const satisfies readonly StaffRole[]
/** Who may copy a customer's order link (the link is the key to their order page). */
export const CUSTOMER_LINK_ROLES = ['owner', 'admin', 'support', 'fulfillment'] as const satisfies readonly StaffRole[]
/** Who may change stock. */
export const STOCK_ROLES = ['owner', 'admin', 'fulfillment'] as const satisfies readonly StaffRole[]

export const hasRole = (role: StaffRole, allowed: readonly StaffRole[]) => allowed.includes(role)

const DEV_STAFF: Staff = { id: 'dev', email: 'dev@triplen.local', name: 'Dev Owner', role: 'owner', dev: true }

/** The signed-in staff member: null = signed out, 'denied' = signed in but not in the staff table. */
const resolve = cache(async (): Promise<Staff | 'denied' | null> => {
  await connection() // never prerender: the answer depends on the request's cookies
  if (!supabaseEnv()) return DEV_STAFF // development without Supabase: sign in as a local owner
  const supabase = await createServerSupabase()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null
  const row = await findStaffForAuthUser({ id: user.id, email: user.email, emailConfirmed: !!user.email_confirmed_at })
  return row ? { id: row.id, email: row.email, name: row.name, role: row.role, dev: false } : 'denied'
})

/**
 * Server-side gate for every studio page and server action. Call it at the top; do not rely on the layout alone,
 * layouts do not re-render on client navigation.
 * Signed out -> /login. Signed in without the role (or not a staff member) -> the calm "Akses tidak tersedia" page.
 * ponytail: Next's forbidden() would render this inside the shell, but it needs experimental.authInterrupts.
 */
export async function requireStaff(roles?: readonly StaffRole[]): Promise<Staff> {
  const staff = await resolve()
  if (!staff) redirect('/login')
  if (staff === 'denied' || (roles && !hasRole(staff.role, roles))) redirect('/auth/akses-tidak-tersedia')
  return staff
}

/** The signed-in staff member, or null. For the login page. */
export async function currentStaff(): Promise<Staff | null> {
  const staff = await resolve()
  return staff === 'denied' ? null : staff
}
