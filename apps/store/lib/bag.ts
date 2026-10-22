import 'server-only'
import { cookies } from 'next/headers'
import { createCart, getCart, isUuid, type CartView } from '@triplen/db'

// The bag lives in Postgres; the browser only holds its id in an httpOnly cookie.
export const BAG_COOKIE = 'tn_bag'

export async function bagId(): Promise<string | null> {
  const id = (await cookies()).get(BAG_COOKIE)?.value
  return isUuid(id) ? id : null
}

/** For server components: the current bag, or null when the visitor has none yet. */
export async function getBag(): Promise<CartView | null> {
  return getCart(await bagId())
}

/** For server actions: the current bag id, creating the bag (and cookie) on first add. */
export async function ensureBagId(): Promise<string> {
  const existing = await bagId()
  if (existing && (await getCart(existing))) return existing
  const id = await createCart()
  ;(await cookies()).set(BAG_COOKIE, id, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  return id
}
