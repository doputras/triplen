import { and, eq, isNull, sql } from 'drizzle-orm'
import { db } from './client'
import { staff } from './schema'

/**
 * The staff row for a signed-in auth user, or null. Matches by auth user id. The first time, it falls back to
 * the email, but only when the auth provider confirmed that email (anyone can sign up with someone else's
 * address) and only for a row not linked yet; that match links the row, so every later sign-in is by id alone.
 */
export async function findStaffForAuthUser(user: { id: string; email?: string | null; emailConfirmed: boolean }) {
  const byId = () => db.query.staff.findFirst({ where: eq(staff.authUserId, user.id) })
  const linked = await byId()
  if (linked) return linked
  const email = user.email?.trim().toLowerCase()
  if (!email || !user.emailConfirmed) return null
  const [first] = await db
    .update(staff)
    .set({ authUserId: user.id })
    .where(and(eq(sql`lower(${staff.email})`, email), isNull(staff.authUserId)))
    .returning()
  return first ?? (await byId()) ?? null // null from the update + a row by id = another request just linked it
}
