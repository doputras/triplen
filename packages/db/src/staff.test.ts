import assert from 'node:assert/strict'
import { randomInt, randomUUID } from 'node:crypto'
import { after, test } from 'node:test'
import { eq } from 'drizzle-orm'
import { db } from './client'
import { findStaffForAuthUser } from './staff'
import { staff } from './schema'

const run = `${Date.now().toString(36)}${randomInt(1e6).toString(36)}`
const email = `Owner.${run}@Example.com`
const authId = randomUUID()
const row = () => db.query.staff.findFirst({ where: eq(staff.email, email) })

after(async () => {
  await db.delete(staff).where(eq(staff.email, email))
  await db.$client.end()
})

test('staff are matched by confirmed email once, then linked to the auth user id', async () => {
  await db.insert(staff).values({ email, name: 'Test Owner', role: 'owner' })
  const me = { id: authId, email: email.toUpperCase(), emailConfirmed: true }

  // An unconfirmed sign-up with the owner's address gets nothing, and links nothing.
  assert.equal(await findStaffForAuthUser({ ...me, id: randomUUID(), emailConfirmed: false }), null)
  assert.equal((await row())?.authUserId, null)

  // The real, confirmed owner is matched by email and linked.
  assert.equal((await findStaffForAuthUser(me))?.role, 'owner')
  assert.equal((await row())?.authUserId, authId)

  // From then on the id decides: same user passes even unconfirmed, a different user with the same email is refused.
  assert.equal((await findStaffForAuthUser({ ...me, emailConfirmed: false }))?.email, email)
  assert.equal(await findStaffForAuthUser({ ...me, id: randomUUID() }), null)
  assert.equal(await findStaffForAuthUser({ id: randomUUID(), email: null, emailConfirmed: true }), null)
})
