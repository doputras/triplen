import assert from 'node:assert/strict'
import { randomInt } from 'node:crypto'
import { after, before, test } from 'node:test'
import { eq, inArray } from 'drizzle-orm'
import { db } from './client'
import { MaterialError, moveMaterial, type MaterialErrorCode, type MaterialMove } from './materials'
import { materialMovements, materials, partners, productionOrders, products } from './schema'

// Runs against the local dev database. Everything it creates carries the run suffix and is deleted afterwards.

const run = `${Date.now().toString(36)}${randomInt(1e6).toString(36)}`.toUpperCase()

let productId = ''
let supplierId = ''
let ownSupplierId = '' // deactivated, and the supplier of the "own supplier" material
let tailorId = ''
const order = { open: '', done: '', cancelled: '' }
const materialIds: string[] = []
let seq = 0

const materialRow = async (id: string) => (await db.select().from(materials).where(eq(materials.id, id)))[0]
const movementsOf = (id: string) => db.select().from(materialMovements).where(eq(materialMovements.materialId, id)).orderBy(materialMovements.createdAt)

async function newMaterial(onHand: number, unitCostIdr: number, opts: { supplierId?: string } = {}): Promise<string> {
  const [m] = await db
    .insert(materials)
    .values({ name: `Test Bahan ${run} ${++seq}`, kind: 'fabric', unit: 'm', onHand, unitCostIdr, supplierId: opts.supplierId })
    .returning({ id: materials.id })
  materialIds.push(m.id)
  return m.id
}

async function refused(code: MaterialErrorCode, move: MaterialMove) {
  await assert.rejects(moveMaterial(move), (e) => e instanceof MaterialError && e.code === code, code)
}

before(async () => {
  const [p] = await db
    .insert(products)
    .values({
      slug: `test-materials-${run.toLowerCase()}`,
      number: '99',
      name: `Test Set ${run}`,
      pattern: 'stripe',
      swatch: 'stripe',
      cutLine: 'Test',
      inside: 'Test',
      description: 'Test product, deleted after the material tests.',
      fabric: 'Test',
      priceIdr: 300_000,
      comfortCool: 3,
      comfortSoft: 3,
      comfortDrape: 3,
      sortOrder: 9999,
    })
    .returning({ id: products.id })
  productId = p.id
  const ps = await db
    .insert(partners)
    .values([
      { kind: 'supplier', name: `Test Pemasok ${run}` },
      { kind: 'supplier', name: `Test Pemasok Lama ${run}`, active: false },
      { kind: 'tailor', name: `Test Penjahit ${run}` },
    ])
    .returning({ id: partners.id, kind: partners.kind, active: partners.active })
  supplierId = ps.find((x) => x.kind === 'supplier' && x.active)!.id
  ownSupplierId = ps.find((x) => x.kind === 'supplier' && !x.active)!.id
  tailorId = ps.find((x) => x.kind === 'tailor')!.id
  const pos = await db
    .insert(productionOrders)
    .values([
      { number: `PO-T-${run}-1`, productId, tailorId, quantities: { M: 10 }, stage: 'sewing' },
      { number: `PO-T-${run}-2`, productId, tailorId, quantities: { M: 10 }, stage: 'done' },
      { number: `PO-T-${run}-3`, productId, tailorId, quantities: { M: 10 }, stage: 'cancelled' },
    ])
    .returning({ id: productionOrders.id, stage: productionOrders.stage })
  order.open = pos.find((x) => x.stage === 'sewing')!.id
  order.done = pos.find((x) => x.stage === 'done')!.id
  order.cancelled = pos.find((x) => x.stage === 'cancelled')!.id
})

after(async () => {
  if (materialIds.length) {
    await db.delete(materialMovements).where(inArray(materialMovements.materialId, materialIds))
    await db.delete(materials).where(inArray(materials.id, materialIds))
  }
  await db.delete(productionOrders).where(inArray(productionOrders.id, Object.values(order).filter(Boolean)))
  if (productId) await db.delete(products).where(eq(products.id, productId))
  await db.delete(partners).where(inArray(partners.id, [supplierId, ownSupplierId, tailorId].filter(Boolean)))
  await db.$client.end()
})

test('spec: 10 m at Rp 25.000 + 50 m at Rp 30.000 = 60 m at Rp 29.167; sending 70 m out of 60 is refused and changes nothing', async () => {
  const id = await newMaterial(10, 25_000)
  const result = await moveMaterial({ kind: 'purchase', materialId: id, quantity: 50, supplierId, unitPriceIdr: 30_000, note: ' Nota 17 ' })
  assert.deepEqual(result, { onHand: 60, unitCostIdr: 29_167 })
  const m = await materialRow(id)
  assert.equal(m.onHand, 60)
  assert.equal(m.unitCostIdr, 29_167)

  await refused('insufficient_stock', { kind: 'production', materialId: id, quantity: 70, productionOrderId: order.open })
  const unchanged = await materialRow(id)
  assert.equal(unchanged.onHand, 60)
  assert.equal(unchanged.unitCostIdr, 29_167)
  const rows = await movementsOf(id)
  assert.equal(rows.length, 1, 'the refused movement left no row')
  assert.deepEqual(
    { delta: rows[0].delta, reason: rows[0].reason, unitCostIdr: rows[0].unitCostIdr, partnerId: rows[0].partnerId, productionOrderId: rows[0].productionOrderId, note: rows[0].note },
    { delta: 50, reason: 'purchase', unitCostIdr: 30_000, partnerId: supplierId, productionOrderId: null, note: 'Nota 17' },
  )
})

test('production: negative delta linked to the order and its tailor, at the current average cost; on hand 60 can send all 60', async () => {
  const id = await newMaterial(60, 29_167)
  const result = await moveMaterial({ kind: 'production', materialId: id, quantity: 25.5, productionOrderId: order.open })
  assert.deepEqual(result, { onHand: 34.5, unitCostIdr: 29_167 })
  const [row] = await movementsOf(id)
  assert.equal(row.delta, -25.5)
  assert.equal(row.reason, 'production')
  assert.equal(row.productionOrderId, order.open)
  assert.equal(row.partnerId, tailorId, "the tailor is the order's")
  assert.equal(row.unitCostIdr, 29_167)

  await moveMaterial({ kind: 'production', materialId: id, quantity: 34.5, productionOrderId: order.open })
  assert.equal((await materialRow(id)).onHand, 0, 'exactly everything is allowed')
})

test('production: a done or cancelled order, or an unknown one, is refused', async () => {
  const id = await newMaterial(10, 1_000)
  await refused('order_closed', { kind: 'production', materialId: id, quantity: 1, productionOrderId: order.done })
  await refused('order_closed', { kind: 'production', materialId: id, quantity: 1, productionOrderId: order.cancelled })
  await refused('order_not_found', { kind: 'production', materialId: id, quantity: 1, productionOrderId: crypto.randomUUID() })
  assert.equal((await materialRow(id)).onHand, 10)
  assert.equal((await movementsOf(id)).length, 0)
})

test('adjustment: signed difference, never 0, never below 0; cost stays', async () => {
  const id = await newMaterial(10, 25_000)
  await refused('zero_adjustment', { kind: 'adjustment', materialId: id, difference: 0 })
  await refused('insufficient_stock', { kind: 'adjustment', materialId: id, difference: -10.01 })
  assert.deepEqual(await moveMaterial({ kind: 'adjustment', materialId: id, difference: -2.5, note: 'Sisa potongan' }), { onHand: 7.5, unitCostIdr: 25_000 })
  assert.deepEqual(await moveMaterial({ kind: 'adjustment', materialId: id, difference: 4 }), { onHand: 11.5, unitCostIdr: 25_000 })
  assert.deepEqual(await moveMaterial({ kind: 'adjustment', materialId: id, difference: -11.5 }), { onHand: 0, unitCostIdr: 25_000 })
  const rows = await movementsOf(id)
  assert.deepEqual(rows.map((r) => [r.reason, r.delta]), [['adjustment', -2.5], ['adjustment', 4], ['adjustment', -11.5]])
  assert.equal(rows[0].note, 'Sisa potongan')
  assert.equal(rows[0].partnerId, null)
})

test('purchase onto an empty shelf sets the cost to the price itself; a price of 0 is allowed', async () => {
  const id = await newMaterial(0, 0)
  assert.deepEqual(await moveMaterial({ kind: 'purchase', materialId: id, quantity: 5, supplierId, unitPriceIdr: 18_000 }), { onHand: 5, unitCostIdr: 18_000 })
  assert.deepEqual(await moveMaterial({ kind: 'purchase', materialId: id, quantity: 5, supplierId, unitPriceIdr: 0 }), { onHand: 10, unitCostIdr: 9_000 })
})

test('quantities are hundredths: no float drift, no third decimal, nothing but a positive number where one is needed', async () => {
  const id = await newMaterial(0, 0)
  for (const q of [0.1, 0.2, 0.07]) await moveMaterial({ kind: 'adjustment', materialId: id, difference: q })
  assert.equal((await materialRow(id)).onHand, 0.37)

  for (const quantity of [0, -1, 0.001, 1.005, Number.NaN, Infinity, 1_000_001]) {
    await refused('invalid_quantity', { kind: 'purchase', materialId: id, quantity, supplierId, unitPriceIdr: 1_000 })
    await refused('invalid_quantity', { kind: 'production', materialId: id, quantity, productionOrderId: order.open })
  }
  await refused('invalid_quantity', { kind: 'adjustment', materialId: id, difference: 0.001 })
  for (const unitPriceIdr of [-1, 1.5, Number.NaN, 10_000_001]) await refused('invalid_price', { kind: 'purchase', materialId: id, quantity: 1, supplierId, unitPriceIdr })
  assert.equal((await materialRow(id)).onHand, 0.37)
  assert.equal((await movementsOf(id)).length, 3)
})

test('purchase: the supplier must be a supplier; a deactivated one only if it is the material\'s own', async () => {
  const id = await newMaterial(1, 1_000)
  await refused('supplier_invalid', { kind: 'purchase', materialId: id, quantity: 1, supplierId: tailorId, unitPriceIdr: 1_000 })
  await refused('supplier_invalid', { kind: 'purchase', materialId: id, quantity: 1, supplierId: ownSupplierId, unitPriceIdr: 1_000 })
  await refused('supplier_invalid', { kind: 'purchase', materialId: id, quantity: 1, supplierId: crypto.randomUUID(), unitPriceIdr: 1_000 })
  const own = await newMaterial(1, 1_000, { supplierId: ownSupplierId })
  await moveMaterial({ kind: 'purchase', materialId: own, quantity: 1, supplierId: ownSupplierId, unitPriceIdr: 1_000 })
  assert.equal((await materialRow(own)).onHand, 2)
  assert.equal((await materialRow(id)).onHand, 1)
})

test('an unknown material is refused', async () => {
  await refused('material_not_found', { kind: 'adjustment', materialId: crypto.randomUUID(), difference: 1 })
})

test('row lock: a movement waits for a concurrent change to the material and works from its new balance', async () => {
  const id = await newMaterial(60, 1_000)
  let sent!: Promise<unknown>
  await db.transaction(async (tx) => {
    await tx.select().from(materials).where(eq(materials.id, id)).for('update') // someone else holds the row
    sent = moveMaterial({ kind: 'production', materialId: id, quantity: 40, productionOrderId: order.open })
    sent.catch(() => {}) // asserted below
    await new Promise((resolve) => setTimeout(resolve, 300)) // long enough for the movement to be waiting on the lock
    await tx.update(materials).set({ onHand: 30 }).where(eq(materials.id, id))
  })
  // Without the lock it would have read 60 before the change and written 20 over it.
  await assert.rejects(sent, (e) => e instanceof MaterialError && e.code === 'insufficient_stock' && e.onHand === 30)
  assert.equal((await materialRow(id)).onHand, 30)
  assert.equal((await movementsOf(id)).length, 0)
})
