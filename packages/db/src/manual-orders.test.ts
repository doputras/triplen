import assert from 'node:assert/strict'
import { randomInt } from 'node:crypto'
import { after, before, test } from 'node:test'
import { eq, inArray } from 'drizzle-orm'
import { db } from './client'
import { cancelManualOrder, createManualOrder, markManualOrderPaid, type ManualOrderInput } from './manual-orders'
import { OrderError, normalizeWhatsapp, releaseExpiredHolds } from './orders'
import { customers, orders, payments, productVariants, products, stockMovements } from './schema'

// Runs against the local dev database.

const MINUTE = 60_000
const run = `${Date.now().toString(36)}${randomInt(1e6).toString(36)}`.toUpperCase()
const phone = `0897 ${String(randomInt(1e8)).padStart(8, '0')}`
let productId = ''
let M = ''
const orderIds: string[] = []

const variant = async () => (await db.select().from(productVariants).where(eq(productVariants.id, M)))[0]
const movements = (orderId: string) => db.select().from(stockMovements).where(eq(stockMovements.orderId, orderId))
const runOrders = () => db.select({ id: orders.id }).from(orders).where(eq(orders.contactName, `Uji Manual ${run}`))
const orderRow = async (id: string) => (await db.select().from(orders).where(eq(orders.id, id)))[0]

const base = (over: Partial<ManualOrderInput> = {}): ManualOrderInput => ({
  channel: 'whatsapp',
  contactName: `Uji Manual ${run}`,
  phone,
  addressLine: 'Jl. Cihampelas No. 118',
  district: 'Coblong',
  city: 'Kota Bandung',
  province: 'Jawa Barat',
  postalCode: '40131',
  items: [{ variantId: M, quantity: 2, unitPriceIdr: 250_000 }],
  discountIdr: 20_000,
  courier: 'jne',
  courierService: 'JNE REG',
  shippingIdr: 15_000,
  paymentMethod: 'transfer',
  paid: true,
  ...over,
})

async function place(over: Partial<ManualOrderInput> = {}) {
  const placed = await createManualOrder(base(over))
  orderIds.push(placed.order.id)
  return placed
}

before(async () => {
  const [p] = await db
    .insert(products)
    .values({
      slug: `test-manual-${run.toLowerCase()}`,
      number: '98',
      name: `Test Manual ${run}`,
      pattern: 'stripe',
      swatch: 'stripe',
      cutLine: 'Test',
      inside: 'Test',
      description: 'Test product, deleted after the manual order tests.',
      fabric: 'Test',
      priceIdr: 300_000,
      comfortCool: 3,
      comfortSoft: 3,
      comfortDrape: 3,
      sortOrder: 9999,
    })
    .returning({ id: products.id })
  productId = p.id
  const [v] = await db.insert(productVariants).values({ productId, size: 'M', sku: `TN-TESTM-${run}-M`, stock: 20, unitCostIdr: 125_000 }).returning()
  M = v.id
})

after(async () => {
  if (orderIds.length) await db.delete(orders).where(inArray(orders.id, orderIds))
  await db.delete(customers).where(eq(customers.whatsapp, normalizeWhatsapp(phone)!))
  if (productId) await db.delete(products).where(eq(products.id, productId))
  await db.$client.end()
})

test('paid manual order: override prices, discount, shipping, sale movement, customer linked', async () => {
  const { order, items } = await place()
  assert.equal(order.totalIdr, 495_000)
  assert.equal(order.subtotalIdr, 500_000)
  assert.equal(order.status, 'paid')
  assert.equal(order.channel, 'whatsapp')
  assert.equal(order.courierService, 'JNE REG')
  assert.equal(order.paymentExpiresAt, null)
  assert.ok(order.paidAt)
  assert.ok(order.customerId)
  assert.equal(order.whatsapp, normalizeWhatsapp(phone))
  assert.deepEqual([items[0].unitPriceIdr, items[0].unitCostIdr, items[0].quantity], [250_000, 125_000, 2])
  const v = await variant()
  assert.equal(v.stock, 18)
  assert.equal(v.reserved, 0)
  const m = await movements(order.id)
  assert.deepEqual(m.map((r) => [r.reason, r.delta]), [['sale', -2]])
})

test('unpaid: reserves, survives releaseExpiredHolds, then paid turns the hold into a sale once', async () => {
  const before = await variant()
  const { order } = await place({ paid: false })
  assert.equal(order.status, 'pending_payment')
  assert.equal(order.paymentExpiresAt, null)
  assert.equal((await db.select().from(payments).where(eq(payments.orderId, order.id))).length, 0)
  assert.equal((await variant()).reserved, before.reserved + 2)
  await releaseExpiredHolds(new Date(Date.now() + 365 * 24 * 60 * MINUTE))
  assert.equal((await orderRow(order.id)).status, 'pending_payment')

  assert.equal(await markManualOrderPaid(order.number), true)
  assert.equal(await markManualOrderPaid(order.id), false)
  const after = await variant()
  assert.equal(after.reserved, before.reserved)
  assert.equal(after.stock, before.stock - 2)
  const row = await orderRow(order.id)
  assert.equal(row.status, 'paid')
  assert.ok(row.paidAt)
  assert.equal((await movements(order.id)).length, 1)
})

test('unpaid then cancelled: hold released, stock unchanged, second cancel does nothing', async () => {
  const before = await variant()
  const { order } = await place({ paid: false })
  assert.equal(await cancelManualOrder(order.id), true)
  assert.equal(await cancelManualOrder(order.number), false)
  assert.equal(await markManualOrderPaid(order.id), false)
  const after = await variant()
  assert.deepEqual([after.stock, after.reserved], [before.stock, before.reserved])
  assert.equal((await orderRow(order.id)).status, 'cancelled')
})

test('more than available is refused with the line data and nothing is written', async () => {
  const before = await variant()
  const count = (await runOrders()).length
  await assert.rejects(
    createManualOrder(base({ items: [{ variantId: M, quantity: 10, unitPriceIdr: 250_000 }, { variantId: M, quantity: 10, unitPriceIdr: 250_000 }] })),
    (e: unknown) => e instanceof OrderError && e.code === 'insufficient_stock' && e.line?.requested === 20 && e.line.available === before.stock - before.reserved && e.line.size === 'M' && e.line.productName === `Test Manual ${run}`,
  )
  assert.deepEqual(await variant(), before)
  assert.equal((await runOrders()).length, count)
})

test('Shopee masked phone saves as typed with no customer; WhatsApp invalid phone is refused', async () => {
  const { order } = await place({ channel: 'shopee', phone: ' ******47 ', paymentMethod: 'marketplace' })
  assert.equal(order.whatsapp, '******47')
  assert.equal(order.customerId, null)
  await assert.rejects(createManualOrder(base({ phone: '******47' })), (e: unknown) => e instanceof OrderError && e.code === 'invalid_whatsapp')
  await assert.rejects(createManualOrder(base({ channel: 'instagram', phone: '022 2034 5678' })), (e: unknown) => e instanceof OrderError && e.code === 'invalid_whatsapp')
})


test('bad numbers are refused before anything is written', async () => {
  const before = await variant()
  const count = (await runOrders()).length
  const item = (quantity: number, unitPriceIdr = 250_000) => [{ variantId: M, quantity, unitPriceIdr }]
  const bad: Partial<ManualOrderInput>[] = [
    { items: item(0) },
    { items: item(-1) },
    { items: item(1.5) },
    { items: [...item(3), ...item(-1)] },
    { items: item(1, 0) },
    { items: item(1, -5) },
    { discountIdr: -1 },
    { discountIdr: 500_001 },
    { shippingIdr: -1 },
    { shippingIdr: 1.5 },
  ]
  for (const over of bad) {
    await assert.rejects(createManualOrder(base({ paid: false, ...over })), (e: unknown) => e instanceof OrderError && e.code === 'invalid_amount', JSON.stringify(over))
  }
  assert.deepEqual(await variant(), before)
  assert.equal((await runOrders()).length, count)
})
