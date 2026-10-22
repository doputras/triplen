import assert from 'node:assert/strict'
import { randomInt } from 'node:crypto'
import { after, before, test } from 'node:test'
import { eq, inArray } from 'drizzle-orm'
// The Midtrans helpers live in the store; they're pure, so they're tested here with the rest of the money path.
import { midtransEvent, midtransSignature, sandboxInProduction, verifyMidtransSignature } from '../../../apps/store/lib/payments/notification'
import { addItem, applyVoucher, createCart, getCart } from './cart'
import { db } from './client'
import {
  OrderError,
  applyPaymentEvent,
  claimPaymentCheck,
  createOrderFromCart,
  expireOrder,
  getOrderByNumber,
  markOrderPaid,
  normalizeWhatsapp,
  releaseExpiredHolds,
  saveCheckoutDetails,
  startPaymentAttempt,
  type PlacedOrder,
} from './orders'
import { carts, customers, orders, payments, productVariants, products, stockMovements, vouchers, type CheckoutDetails } from './schema'
import { isBandungArea, shippingFee, shippingOptions } from './shipping'
import { quoteShipping } from './shipping-rates'

// Runs against the local dev database (PGlite is one session: keep every step sequential).

const run = `${Date.now().toString(36)}${randomInt(1e6).toString(36)}`.toUpperCase()
const whatsappInput = `0899 ${String(randomInt(1e8)).padStart(8, '0')}`
const whatsapp = normalizeWhatsapp(whatsappInput)!
const voucherCode = `TST${run}`
const minVoucherCode = `MIN${run}`
const giftWhatsappInput = `0898 ${String(randomInt(1e8)).padStart(8, '0')}`
const giftWhatsapp = normalizeWhatsapp(giftWhatsappInput)!
const MINUTE = 60_000

let productId = ''
const variant = { S: '', M: '' }
const cartIds: string[] = []
const orderIds: string[] = []

const details: CheckoutDetails = {
  name: 'Uji Coba',
  whatsapp: whatsappInput,
  email: 'Uji@Example.com',
  addressLine: 'Jl. Cihampelas No. 118',
  district: 'Coblong',
  city: 'Kota Bandung',
  province: 'Jawa Barat',
  postalCode: '40131',
  courier: 'jne',
}

const variantRow = async (id: string) => (await db.select().from(productVariants).where(eq(productVariants.id, id)))[0]
const orderRow = async (id: string) => (await db.select().from(orders).where(eq(orders.id, id)))[0]
const paymentRow = async (providerOrderId: string) => (await db.select().from(payments).where(eq(payments.providerOrderId, providerOrderId)))[0]
const setStock = (id: string, stock: number) => db.update(productVariants).set({ stock }).where(eq(productVariants.id, id))

async function bag(lines: [string, number][], opts: { voucher?: boolean; courier?: CheckoutDetails['courier']; details?: Partial<CheckoutDetails> } = {}): Promise<string> {
  const cartId = await createCart()
  cartIds.push(cartId)
  for (const [variantId, qty] of lines) await addItem(cartId, variantId, qty)
  if (opts.voucher) await db.update(carts).set({ voucherCode }).where(eq(carts.id, cartId))
  await saveCheckoutDetails(cartId, { ...details, ...opts.details, courier: opts.courier ?? 'jne' })
  return cartId
}

async function place(lines: [string, number][], opts: { method?: 'qris' | 'va_bca'; now?: Date; voucher?: boolean; details?: Partial<CheckoutDetails> } = {}): Promise<PlacedOrder> {
  const cartId = await bag(lines, opts)
  const placed = await createOrderFromCart({ cartId, method: opts.method ?? 'qris', provider: 'mock', now: opts.now })
  orderIds.push(placed.order.id)
  return placed
}

before(async () => {
  const [p] = await db
    .insert(products)
    .values({
      slug: `test-orders-${run.toLowerCase()}`,
      number: '99',
      name: `Test Set ${run}`,
      pattern: 'stripe',
      swatch: 'stripe',
      cutLine: 'Test',
      inside: 'Test',
      description: 'Test product, deleted after the order tests.',
      fabric: 'Test',
      priceIdr: 300_000,
      comfortCool: 3,
      comfortSoft: 3,
      comfortDrape: 3,
      sortOrder: 9999,
    })
    .returning({ id: products.id })
  productId = p.id
  const vs = await db
    .insert(productVariants)
    .values([
      { productId, size: 'S', sku: `TN-TEST-${run}-S`, stock: 50, unitCostIdr: 120_000 },
      { productId, size: 'M', sku: `TN-TEST-${run}-M`, stock: 50, unitCostIdr: 125_000 },
    ])
    .returning()
  variant.S = vs.find((v) => v.size === 'S')!.id
  variant.M = vs.find((v) => v.size === 'M')!.id
  await db.insert(vouchers).values([{ code: voucherCode, percentOff: 10 }, { code: minVoucherCode, percentOff: 10, minSubtotalIdr: 500_000 }])
})

after(async () => {
  if (orderIds.length) await db.delete(orders).where(inArray(orders.id, orderIds))
  if (cartIds.length) await db.delete(carts).where(inArray(carts.id, cartIds))
  await db.delete(customers).where(inArray(customers.whatsapp, [whatsapp, giftWhatsapp]))
  if (productId) await db.delete(products).where(eq(products.id, productId)) // cascades variants and their stock movements
  await db.delete(vouchers).where(inArray(vouchers.code, [voucherCode, minVoucherCode]))
  await db.$client.end()
})

test('WhatsApp numbers normalise to 62… digits, mobile only', () => {
  for (const input of ['0812 2045 7781', '+62 812-2045-7781', '6281220457781', '812 2045 7781', '+62 0812 2045 7781', '(0812) 2045.7781']) {
    assert.equal(normalizeWhatsapp(input), '6281220457781', input)
  }
  for (const input of ['022 2034 5678', '0812', '0812 2045 7781 1234', '+1 415 555 0100', 'O812 2045 7781', '']) {
    assert.equal(normalizeWhatsapp(input), null, input)
  }
})

test('Midtrans signature: sha512(order_id + status_code + gross_amount + server key), checked strictly', () => {
  const key = 'SB-Mid-server-test'
  // Expected value computed independently: printf '%s' 'TN-261020-7KQ4-12002750000.00SB-Mid-server-test' | sha512sum
  const expected =
    'ccbc9180e091010f81b7b6ba0dcbe36504e3afde16941a38a2d97ed4f8a86b16ca0b0bd2c43995f41404743945ba6abb55cdf1be47961151bc4e8e13eab1247e'
  assert.equal(midtransSignature('TN-261020-7KQ4-1', '200', '2750000.00', key), expected)
  const body = { order_id: 'TN-261020-7KQ4-1', status_code: '200', gross_amount: '2750000.00', signature_key: expected, transaction_status: 'settlement' }
  assert.equal(verifyMidtransSignature(body, key), true)
  assert.equal(verifyMidtransSignature({ ...body, signature_key: expected.toUpperCase() }, key), true)
  assert.equal(verifyMidtransSignature({ ...body, gross_amount: '1.00' }, key), false)
  assert.equal(verifyMidtransSignature({ ...body, status_code: 200 }, key), false)
  assert.equal(verifyMidtransSignature({ ...body, signature_key: expected.slice(1) }, key), false)
  assert.equal(verifyMidtransSignature(body, 'another-key'), false)
  assert.equal(verifyMidtransSignature(body, ''), false)
})

test('Midtrans statuses map to order events', () => {
  assert.equal(midtransEvent('settlement', 'accept'), 'settlement')
  assert.equal(midtransEvent('capture', 'accept'), 'settlement')
  assert.equal(midtransEvent('capture', 'challenge'), 'pending')
  assert.equal(midtransEvent('capture', 'deny'), 'deny')
  assert.equal(midtransEvent('expire', 'accept'), 'expire')
  assert.equal(midtransEvent('chargeback', undefined), 'refund')
  assert.equal(midtransEvent('authorize', 'accept'), 'pending')
})

test('GoSend is offered only in the Bandung area; flat fees otherwise', () => {
  for (const city of ['Kota Bandung', 'KABUPATEN BANDUNG', 'Kab. Bandung Barat', 'Cimahi', ' kota  cimahi ']) assert.ok(isBandungArea(city), city)
  for (const city of ['Jakarta Selatan', 'Bandungan', 'Kota Bandar Lampung']) assert.ok(!isBandungArea(city), city)
  assert.deepEqual(shippingOptions('Kota Bandung').map((o) => o.courier), ['gosend', 'sicepat', 'jne', 'jnt'])
  assert.deepEqual(shippingOptions('Surabaya').map((o) => o.courier), ['sicepat', 'jne', 'jnt'])
  assert.equal(shippingFee('gosend', 'Cimahi'), 25_000)
  assert.equal(shippingFee('jnt', 'Surabaya'), 17_000)
  assert.throws(() => shippingFee('gosend', 'Surabaya'))
})

test('placing an order holds stock, snapshots prices, recomputes totals and empties the bag', async () => {
  const s0 = await variantRow(variant.S)
  const m0 = await variantRow(variant.M)
  const cartId = await bag([[variant.S, 2], [variant.M, 1]], { voucher: true })
  await db.update(products).set({ priceIdr: 310_000 }).where(eq(products.id, productId)) // price changes after it went in the bag
  try {
    const { order, items, payment } = await createOrderFromCart({ cartId, method: 'va_bca', provider: 'mock', attribution: { utm_source: 'ig', _fbp: 'fb.1.123' } })
    orderIds.push(order.id)

    assert.match(order.number, /^TN-\d{6}-[0-9A-HJKMNP-TV-Z]{4}$/)
    assert.equal(Buffer.from(order.accessToken, 'base64url').length, 32)
    assert.equal(order.subtotalIdr, 930_000) // 3 × the current price, not the price when added
    assert.equal(order.discountIdr, 93_000)
    assert.equal(order.shippingIdr, 18_000)
    assert.equal(order.totalIdr, 855_000)
    assert.equal(order.voucherCode, voucherCode)
    assert.equal(order.whatsapp, whatsapp)
    assert.equal(order.courierService, 'JNE Reguler')
    assert.deepEqual(order.attribution, { utm_source: 'ig', _fbp: 'fb.1.123' })
    assert.equal(order.paymentExpiresAt!.getTime() - order.createdAt.getTime(), 24 * 60 * MINUTE)

    assert.deepEqual(items.map((i) => [i.size, i.quantity, i.unitPriceIdr, i.unitCostIdr]).sort(), [['M', 1, 310_000, 125_000], ['S', 2, 310_000, 120_000]])
    assert.equal(payment.providerOrderId, `${order.number}-1`)
    assert.equal(payment.grossIdr, 855_000)
    assert.equal(payment.status, 'pending')

    assert.equal((await variantRow(variant.S)).reserved, s0.reserved + 2)
    assert.equal((await variantRow(variant.M)).reserved, m0.reserved + 1)
    assert.equal((await variantRow(variant.S)).stock, s0.stock)

    const cart = await getCart(cartId)
    assert.equal(cart?.lines.length, 0)
    assert.equal(cart?.voucher, null)

    const [customer] = await db.select().from(customers).where(eq(customers.whatsapp, whatsapp))
    assert.equal(order.customerId, customer.id)
    assert.equal(customer.email, 'uji@example.com')
  } finally {
    await db.update(products).set({ priceIdr: 300_000 }).where(eq(products.id, productId))
  }
})

test('insufficient stock throws a typed error naming the line and changes nothing', async () => {
  const cartId = await bag([[variant.M, 2]])
  const m0 = await variantRow(variant.M)
  await setStock(variant.M, m0.reserved + 1) // someone else bought the rest after it went in the bag
  try {
    const ordersBefore = await db.$count(orders, eq(orders.whatsapp, whatsapp))
    await assert.rejects(
      createOrderFromCart({ cartId, method: 'qris', provider: 'mock' }),
      (e: unknown) => e instanceof OrderError && e.code === 'insufficient_stock' && e.line?.sku === `TN-TEST-${run}-M` && e.line.requested === 2 && e.line.available === 1,
    )
    assert.equal((await variantRow(variant.M)).reserved, m0.reserved)
    assert.equal(await db.$count(orders, eq(orders.whatsapp, whatsapp)), ordersBefore)
    assert.equal((await getCart(cartId))?.lines.length, 1)
  } finally {
    await setStock(variant.M, m0.stock)
  }
})

test('the order is placed only at the total the pay step showed: a different one throws total_changed and holds nothing', async () => {
  const cartId = await bag([[variant.S, 1]])
  const shown = 300_000 + shippingFee('jne', details.city) // what the pay step added up
  const s0 = await variantRow(variant.S)
  const ordersBefore = await db.$count(orders, eq(orders.whatsapp, whatsapp))
  await db.update(products).set({ priceIdr: 310_000 }).where(eq(products.id, productId)) // the price moved after the pay step rendered
  try {
    await assert.rejects(createOrderFromCart({ cartId, method: 'qris', provider: 'mock', expectedTotalIdr: shown }), (e: unknown) => e instanceof OrderError && e.code === 'total_changed')
    assert.equal((await variantRow(variant.S)).reserved, s0.reserved)
    assert.equal(await db.$count(orders, eq(orders.whatsapp, whatsapp)), ordersBefore)
    assert.equal((await getCart(cartId))?.lines.length, 1)

    const placed = await createOrderFromCart({ cartId, method: 'qris', provider: 'mock', expectedTotalIdr: shown + 10_000 }) // looking again: the new total
    orderIds.push(placed.order.id)
    assert.equal(placed.order.totalIdr, shown + 10_000)
    assert.equal((await variantRow(variant.S)).reserved, s0.reserved + 1)
    assert.equal((await getCart(cartId))?.lines.length, 0)
  } finally {
    await db.update(products).set({ priceIdr: 300_000 }).where(eq(products.id, productId))
  }
})

test('a picked destination is priced live (dev mock): the service is snapshotted, the fee comes from the quote', async () => {
  const live = { destinationId: 'm-40252', city: 'Bandung', service: 'REG' }
  const { options } = await quoteShipping({ ...live, kg: 1 })
  const jneReg = options.find((o) => o.courier === 'jne' && o.service === 'REG')!
  assert.ok(jneReg.feeIdr !== shippingFee('jne', 'Bandung'), 'live and flat prices differ in the mock')
  const { order } = await place([[variant.S, 1]], { details: live })
  assert.equal(order.shippingIdr, jneReg.feeIdr)
  assert.equal(order.courierService, 'JNE REG')
  assert.equal(order.destinationId, 'm-40252')
  assert.equal(order.totalIdr, 300_000 + jneReg.feeIdr)
})

test('a fee sent along with the checkout details is ignored; an unoffered service is refused', async () => {
  const cartId = await bag([[variant.S, 1]])
  // As if a tampered form posted its own price: saveCheckoutDetails never reads one.
  await saveCheckoutDetails(cartId, { ...details, courier: 'jne', feeIdr: 1, shippingIdr: 1 } as CheckoutDetails)
  const placed = await createOrderFromCart({ cartId, method: 'qris', provider: 'mock' })
  orderIds.push(placed.order.id)
  assert.equal(placed.order.shippingIdr, shippingFee('jne', details.city))

  const other = await bag([[variant.S, 1]])
  await assert.rejects(saveCheckoutDetails(other, { ...details, courier: 'jne', service: 'NOPE' }), (e: unknown) => e instanceof OrderError && e.code === 'courier_unavailable')
  await assert.rejects(saveCheckoutDetails(other, { ...details, city: 'Kota Surabaya', courier: 'gosend' }), (e: unknown) => e instanceof OrderError && e.code === 'courier_unavailable')
})

test('markOrderPaid twice sells the stock once', async () => {
  const s0 = await variantRow(variant.S)
  const { order, payment } = await place([[variant.S, 1]])
  const id = payment.providerOrderId!

  assert.equal(await markOrderPaid(id, { providerRef: 'trx-1' }), 'paid')
  assert.equal(await markOrderPaid(id), 'already_paid')
  assert.equal(await applyPaymentEvent(id, 'settlement'), 'already_paid')

  const s1 = await variantRow(variant.S)
  assert.equal(s1.stock, s0.stock - 1)
  assert.equal(s1.reserved, s0.reserved)
  const paid = await orderRow(order.id)
  assert.equal(paid.status, 'paid')
  assert.ok(paid.paidAt)
  const moves = await db.select().from(stockMovements).where(eq(stockMovements.orderId, order.id))
  assert.deepEqual(moves.map((m) => [m.delta, m.reason, m.unitCostIdr]), [[-1, 'sale', 120_000]])
  const p = await paymentRow(id)
  assert.equal(p.status, 'settlement')
  assert.equal(p.providerRef, 'trx-1')
})

test('a settlement for a different amount is never marked paid', async () => {
  const { order, payment } = await place([[variant.S, 1]])
  assert.equal(await markOrderPaid(payment.providerOrderId!, { grossIdr: order.totalIdr + 1 }), 'amount_mismatch')
  assert.equal((await orderRow(order.id)).status, 'pending_payment')
  assert.equal(await markOrderPaid(payment.providerOrderId!, { grossIdr: order.totalIdr }), 'paid')
})

test('expiring an order releases its hold, once', async () => {
  const s0 = await variantRow(variant.S)
  const { order } = await place([[variant.S, 2]])
  assert.equal((await variantRow(variant.S)).reserved, s0.reserved + 2)
  assert.equal(await expireOrder(order.id), true)
  assert.equal(await expireOrder(order.id), false)
  assert.equal((await orderRow(order.id)).status, 'expired')
  assert.equal((await variantRow(variant.S)).reserved, s0.reserved)
})

test('releaseExpiredHolds only expires pending orders past their window plus grace', async () => {
  const now = Date.now()
  const s0 = await variantRow(variant.S)
  const stale = await place([[variant.S, 1]], { now: new Date(now - 30 * MINUTE) }) // QRIS closed 15 min ago
  const inGrace = await place([[variant.S, 1]], { now: new Date(now - 17 * MINUTE) }) // closed 2 min ago
  const va = await place([[variant.S, 1]], { method: 'va_bca', now: new Date(now - 30 * MINUTE) })
  const paid = await place([[variant.S, 1]], { now: new Date(now - 30 * MINUTE) })
  assert.equal(await markOrderPaid(paid.payment.providerOrderId!), 'paid')

  assert.ok((await releaseExpiredHolds()) >= 1)
  assert.equal((await orderRow(stale.order.id)).status, 'expired')
  assert.equal((await orderRow(inGrace.order.id)).status, 'pending_payment')
  assert.equal((await orderRow(va.order.id)).status, 'pending_payment')
  assert.equal((await orderRow(paid.order.id)).status, 'paid')
  assert.equal((await variantRow(variant.S)).reserved, s0.reserved + 2) // inGrace + va still held

  for (const o of [inGrace, va]) await expireOrder(o.order.id)
})

test('a late settlement takes free stock, or flags a refund when the stock is gone', async () => {
  const s0 = await variantRow(variant.S)
  const late = await place([[variant.S, 1]])
  await expireOrder(late.order.id)
  assert.equal(await markOrderPaid(late.payment.providerOrderId!), 'paid')
  assert.equal((await orderRow(late.order.id)).status, 'paid')
  const s1 = await variantRow(variant.S)
  assert.equal(s1.stock, s0.stock - 1)
  assert.equal(s1.reserved, s0.reserved)

  const tooLate = await place([[variant.S, 1]])
  await expireOrder(tooLate.order.id)
  await setStock(variant.S, s1.reserved) // sold out meanwhile
  try {
    assert.equal(await markOrderPaid(tooLate.payment.providerOrderId!), 'needs_refund')
    assert.equal((await orderRow(tooLate.order.id)).status, 'expired')
    const p = await paymentRow(tooLate.payment.providerOrderId!)
    assert.equal(p.status, 'settlement')
    assert.equal(p.details?.needsRefund, true)
    assert.equal((await variantRow(variant.S)).stock, s1.reserved)
    assert.equal(await markOrderPaid(tooLate.payment.providerOrderId!), 'already_paid')
  } finally {
    await setStock(variant.S, s1.stock)
  }
})

test('switching method: the old attempt is superseded, a double payment is flagged, deny keeps the hold', async () => {
  const s0 = await variantRow(variant.S)
  const { order, payment: first } = await place([[variant.S, 1]], { method: 'va_bca' })
  const second = await startPaymentAttempt(order.id, 'qris', 'mock')
  assert.equal(second.payment.providerOrderId, `${order.number}-2`)
  assert.equal(second.previous?.id, first.id)
  assert.equal(second.order.paymentMethod, 'qris')
  assert.ok(second.order.paymentExpiresAt!.getTime() - Date.now() <= 15 * MINUTE)

  // Our own cancel of the old VA comes back as a notification: it must not cancel the order.
  assert.equal(await applyPaymentEvent(first.providerOrderId!, 'cancel'), 'unchanged')
  assert.equal((await orderRow(order.id)).status, 'pending_payment')

  // A card-style deny on the current attempt keeps the order and its hold.
  assert.equal(await applyPaymentEvent(second.payment.providerOrderId!, 'deny'), 'failed')
  assert.equal((await orderRow(order.id)).status, 'pending_payment')
  assert.equal((await variantRow(variant.S)).reserved, s0.reserved + 1)

  const third = await startPaymentAttempt(order.id, 'va_bca', 'mock')
  assert.equal(await markOrderPaid(third.payment.providerOrderId!), 'paid')
  assert.equal(await markOrderPaid(second.payment.providerOrderId!), 'needs_refund') // paid twice
  await assert.rejects(startPaymentAttempt(order.id, 'qris', 'mock'), (e: unknown) => e instanceof OrderError && e.code === 'not_pending')
  assert.equal((await variantRow(variant.S)).stock, s0.stock - 1)
})

test('expire on the current attempt ends the order; a reversal undoes the sale', async () => {
  const s0 = await variantRow(variant.S)
  const a = await place([[variant.S, 1]])
  assert.equal(await applyPaymentEvent(a.payment.providerOrderId!, 'expire'), 'expired')
  assert.equal(await applyPaymentEvent(a.payment.providerOrderId!, 'expire'), 'unchanged')
  assert.equal((await variantRow(variant.S)).reserved, s0.reserved)

  const b = await place([[variant.S, 1]], { method: 'va_bca' })
  assert.equal(await markOrderPaid(b.payment.providerOrderId!), 'paid')
  assert.equal(await applyPaymentEvent(b.payment.providerOrderId!, 'deny'), 'reversed')
  assert.equal((await orderRow(b.order.id)).status, 'cancelled')
  assert.equal((await variantRow(variant.S)).stock, s0.stock)
  const moves = await db.select().from(stockMovements).where(eq(stockMovements.orderId, b.order.id))
  assert.equal(moves.reduce((n, m) => n + m.delta, 0), 0)
})

test('refunds mark the payment, and the order only for a full refund', async () => {
  const { order, payment } = await place([[variant.S, 1]])
  await markOrderPaid(payment.providerOrderId!)
  assert.equal(await applyPaymentEvent(payment.providerOrderId!, 'partial_refund'), 'partially_refunded')
  assert.equal((await orderRow(order.id)).status, 'paid')
  assert.equal(await applyPaymentEvent(payment.providerOrderId!, 'refund'), 'refunded')
  assert.equal((await orderRow(order.id)).status, 'refunded')
  assert.equal((await paymentRow(payment.providerOrderId!)).status, 'refund')
  assert.equal(await applyPaymentEvent('TN-000000-NONE-1', 'settlement'), 'not_found')
})

test('a settlement the gateway sent without an amount is never marked paid (only leaving the check out skips it)', async () => {
  const { order, payment } = await place([[variant.S, 1]])
  assert.equal(await markOrderPaid(payment.providerOrderId!, { grossIdr: null }), 'amount_mismatch')
  assert.equal((await orderRow(order.id)).status, 'pending_payment')
  assert.equal((await paymentRow(payment.providerOrderId!)).status, 'pending')
  assert.equal(await markOrderPaid(payment.providerOrderId!, { grossIdr: order.totalIdr }), 'paid')
})

test('a reversal after the order was packed or shipped flags the payment for review and leaves the order alone', async () => {
  const s0 = await variantRow(variant.S)
  for (const status of ['packed', 'shipped'] as const) {
    const { order, payment } = await place([[variant.S, 1]], { method: 'va_bca' })
    assert.equal(await markOrderPaid(payment.providerOrderId!), 'paid')
    await db.update(orders).set({ status }).where(eq(orders.id, order.id))
    assert.equal(await applyPaymentEvent(payment.providerOrderId!, 'deny'), 'reversed')
    assert.equal((await orderRow(order.id)).status, status)
    const p = await paymentRow(payment.providerOrderId!)
    assert.equal(p.status, 'deny')
    assert.equal(p.details?.reversed, true)
    assert.equal(p.details?.needsReview, true)
    assert.equal(p.details?.needsRefund, undefined)
  }
  assert.equal((await variantRow(variant.S)).stock, s0.stock - 2) // the sales stand: the parcels are on their way
})

test('the newest attempt is the highest attempt number, whatever created_at says', async () => {
  const { order, payment: first } = await place([[variant.S, 1]], { method: 'va_bca' })
  const second = await startPaymentAttempt(order.id, 'qris', 'mock')
  const third = await startPaymentAttempt(order.id, 'va_bca', 'mock')
  assert.equal(third.previous?.id, second.payment.id)
  // Overlapping attempts can get a created_at in the wrong order; the -N suffix still says which came last.
  await db.update(payments).set({ createdAt: new Date(Date.now() - 60 * MINUTE) }).where(eq(payments.id, third.payment.id))
  const detail = await getOrderByNumber(order.number)
  assert.deepEqual(detail?.payments.map((p) => p.providerOrderId), [third.payment.providerOrderId, second.payment.providerOrderId, first.providerOrderId])
  assert.equal(await applyPaymentEvent(third.payment.providerOrderId!, 'expire'), 'expired') // it is the latest, so its expiry ends the order
  assert.equal((await orderRow(order.id)).status, 'expired')
})

test('claimPaymentCheck lets one poll per 10 seconds through, and only for a pending attempt', async () => {
  const { payment } = await place([[variant.S, 1]])
  assert.equal(await claimPaymentCheck(payment.id), false) // just created
  await db.update(payments).set({ updatedAt: new Date(Date.now() - MINUTE) }).where(eq(payments.id, payment.id))
  assert.equal(await claimPaymentCheck(payment.id), true)
  assert.equal(await claimPaymentCheck(payment.id), false) // the claim itself is the throttle
  await db.update(payments).set({ updatedAt: new Date(Date.now() - MINUTE), status: 'deny' }).where(eq(payments.id, payment.id))
  assert.equal(await claimPaymentCheck(payment.id), false)
})

test('a repeat or gift order keeps the customer name, city and email already on file', async () => {
  const first = await place([[variant.S, 1]], { details: { whatsapp: giftWhatsappInput, name: 'Nadia Pertama', city: 'Kota Bandung', email: 'nadia@example.com' } })
  const second = await place([[variant.S, 1]], { details: { whatsapp: giftWhatsappInput, name: 'Penerima Kado', city: 'Cimahi', email: 'kado@example.com' } })
  assert.equal(second.order.contactName, 'Penerima Kado') // the order keeps what was typed for delivery
  assert.equal(second.order.customerId, first.order.customerId)
  const [customer] = await db.select().from(customers).where(eq(customers.whatsapp, giftWhatsapp))
  assert.deepEqual([customer.name, customer.city, customer.email], ['Nadia Pertama', 'Kota Bandung', 'nadia@example.com'])
})

test('a voucher below its minimum says what the minimum is', async () => {
  const cartId = await createCart()
  cartIds.push(cartId)
  await addItem(cartId, variant.S, 1)
  assert.deepEqual(await applyVoucher(cartId, minVoucherCode), { ok: false, reason: 'min_subtotal', minSubtotalIdr: 500_000 })
  assert.deepEqual(await applyVoucher(cartId, 'NOPE'), { ok: false, reason: 'unknown' })
  await addItem(cartId, variant.S, 1)
  assert.deepEqual(await applyVoucher(cartId, minVoucherCode), { ok: true })
  assert.equal((await getCart(cartId))?.voucher?.minSubtotalIdr, 500_000)
})

test('a production build refuses a Midtrans sandbox setup unless ALLOW_SANDBOX=1', () => {
  const live = { NODE_ENV: 'production', MIDTRANS_IS_PRODUCTION: 'true', MIDTRANS_SERVER_KEY: 'Mid-server-abc' }
  assert.equal(sandboxInProduction(live), false)
  assert.equal(sandboxInProduction({ ...live, MIDTRANS_SERVER_KEY: 'SB-Mid-server-abc' }), true)
  assert.equal(sandboxInProduction({ ...live, MIDTRANS_IS_PRODUCTION: 'false' }), true)
  assert.equal(sandboxInProduction({ ...live, MIDTRANS_IS_PRODUCTION: undefined }), true)
  assert.equal(sandboxInProduction({ ...live, MIDTRANS_SERVER_KEY: 'SB-Mid-server-abc', ALLOW_SANDBOX: '1' }), false)
  assert.equal(sandboxInProduction({ NODE_ENV: 'development', MIDTRANS_SERVER_KEY: 'SB-Mid-server-abc' }), false) // dev and test builds are free to use it
})
