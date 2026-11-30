import { randomBytes, randomInt } from 'node:crypto'
import { and, asc, count, desc, eq, inArray, isNotNull, lt, ne, sql, type AnyColumn, type SQL } from 'drizzle-orm'
import { visible } from './catalog'
import { clearCart, getCart, isUuid } from './cart'
import { db, type Tx } from './client'
import type { PaymentMethod } from './payment-methods'
import { orderTotal, voucherDiscount } from './pricing'
import {
  cartItems,
  carts,
  customers,
  orderItems,
  orders,
  payments,
  productVariants,
  products,
  stockMovements,
  vouchers,
  type CheckoutDetails,
  type Order,
  type OrderItem,
  type OrderStatus,
  type Payment,
  type Size,
} from './schema'
import { parcelKg, type ShippingOption } from './shipping'
import { quoteShipping } from './shipping-rates'

// Orders, stock holds and payment attempts. Every money or stock change happens in one transaction
// and every state transition is a conditional update on the current status, so a repeated or
// concurrent webhook can't apply twice.

// PAYMENT_METHODS, their labels and isPaymentMethod live in ./payment-methods (pure, so client components can use them).
export * from './payment-methods'

/** Minutes the customer has to finish paying with this method (sent to Midtrans as the expiry). */
export function paymentWindowMinutes(method: PaymentMethod): number {
  if (method.startsWith('va_')) return 24 * 60
  if (method === 'card' || method === 'kredivo' || method === 'akulaku') return 60
  return 15 // QRIS and e-wallets
}

export const MAX_HOLD_MINUTES = 24 * 60 // switching methods never holds stock longer than this
export const HOLD_GRACE_MINUTES = 5 // a settlement arriving just after expiry still finds its stock
const MIN_WINDOW_MINUTES = 5 // Midtrans Snap refuses shorter expiries
const MINUTE = 60_000

export type OrderErrorCode =
  | 'empty_cart'
  | 'no_checkout'
  | 'invalid_whatsapp'
  | 'courier_unavailable'
  | 'total_changed'
  | 'insufficient_stock'
  | 'not_found'
  | 'not_pending'
  | 'hold_expired'
  | 'invalid_amount'
export type StockShortfall = { variantId: string; sku: string; productName: string; size: Size; requested: number; available: number }

export class OrderError extends Error {
  constructor(
    public code: OrderErrorCode,
    public line?: StockShortfall,
  ) {
    super(line ? `${code}: ${line.productName} ${line.size} (${line.sku}) wants ${line.requested}, ${line.available} available` : code)
  }
}

/** 08…, +628…, 628… or a bare 8… (the form shows a fixed +62) → "628…". Null unless it's an Indonesian mobile number. */
export function normalizeWhatsapp(input: string): string | null {
  if (/[^\d\s+().-]/.test(input)) return null
  let d = input.replace(/\D/g, '')
  if (d.startsWith('62')) d = d.slice(2)
  if (d.startsWith('0')) d = d.slice(1)
  return /^8[1-9]\d{7,10}$/.test(d) ? `62${d}` : null
}

type ShippingChoice = Pick<CheckoutDetails, 'courier' | 'service' | 'destinationId' | 'city'>

/**
 * The chosen courier service priced now, for this destination and parcel weight (live rates, or the flat list when
 * there is no destination or RajaOngkir is unavailable). courier_unavailable when it isn't offered there.
 * Never takes a price from the customer: the fee always comes from the quote.
 */
export async function shippingFor(choice: ShippingChoice, kg: number): Promise<ShippingOption> {
  const { options } = await quoteShipping({ destinationId: choice.destinationId, city: choice.city, kg })
  const option = options.find((o) => o.courier === choice.courier && (!choice.service || o.service === choice.service))
  if (!option) throw new OrderError('courier_unavailable')
  return option
}

const sameShipping = (a: ShippingChoice, b: ShippingChoice) =>
  a.courier === b.courier && a.service === b.service && a.destinationId === b.destinationId && a.city === b.city

/** Saves step 1 of checkout on the bag. The caller validates the shape; this enforces the invariants. */
export async function saveCheckoutDetails(cartId: string, details: CheckoutDetails): Promise<CheckoutDetails> {
  const whatsapp = normalizeWhatsapp(details.whatsapp)
  if (!whatsapp) throw new OrderError('invalid_whatsapp')
  const cart = await getCart(cartId)
  if (!cart) throw new OrderError('not_found')
  const ship = await shippingFor(details, cart.kg)
  const clean: CheckoutDetails = {
    ...details,
    whatsapp,
    service: ship.service,
    email: details.email?.trim().toLowerCase() || undefined,
    addressNote: details.addressNote?.trim() || undefined,
  }
  const [row] = await db.update(carts).set({ checkout: clean }).where(eq(carts.id, cartId)).returning({ id: carts.id })
  if (!row) throw new OrderError('not_found')
  return clean
}

export async function getCheckoutDetails(cartId: string | null | undefined): Promise<CheckoutDetails | null> {
  if (!isUuid(cartId)) return null
  const row = await db.query.carts.findFirst({ where: eq(carts.id, cartId), columns: { checkout: true } })
  return row?.checkout ?? null
}

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'

/** TN-YYMMDD-XXXX: the date in WIB (UTC+7, no DST) plus 4 Crockford base32 characters. */
export function orderNumber(now: Date): string {
  const wib = new Date(now.getTime() + 7 * 60 * MINUTE).toISOString()
  let tail = ''
  for (let i = 0; i < 4; i++) tail += CROCKFORD[randomInt(32)]
  return `TN-${wib.slice(2, 4)}${wib.slice(5, 7)}${wib.slice(8, 10)}-${tail}`
}

/** Finds or creates the CRM customer for a WhatsApp number. A repeat or gift order never rewrites who the customer already is: only blanks get filled. */
export async function upsertCustomer(tx: Tx, c: { name: string; whatsapp: string; email: string | null; city: string }): Promise<{ id: string }> {
  const [customer] = await tx
    .insert(customers)
    .values(c)
    .onConflictDoUpdate({
      target: customers.whatsapp,
      set: {
        name: sql`coalesce(${customers.name}, excluded.name)`,
        email: sql`coalesce(${customers.email}, excluded.email)`,
        city: sql`coalesce(${customers.city}, excluded.city)`,
      },
    })
    .returning({ id: customers.id })
  return customer
}

/** Inserts the order under a fresh TN-YYMMDD-XXXX number, retrying on the rare number clash. */
export async function insertOrder(tx: Tx, values: Omit<typeof orders.$inferInsert, 'number'>, now: Date): Promise<Order> {
  for (let i = 0; i < 5; i++) {
    const [order] = await tx.insert(orders).values({ ...values, number: orderNumber(now) }).onConflictDoNothing({ target: orders.number }).returning()
    if (order) return order
  }
  throw new Error('Could not allocate a unique order number')
}

async function insertAttempt(tx: Tx, order: Order, method: PaymentMethod, provider: string, expiresAt: Date): Promise<Payment> {
  const [{ n }] = await tx.select({ n: count() }).from(payments).where(eq(payments.orderId, order.id))
  // Midtrans refuses a reused order_id, so every charge attempt gets its own.
  const [payment] = await tx
    .insert(payments)
    .values({ orderId: order.id, provider, method, providerOrderId: `${order.number}-${n + 1}`, grossIdr: order.totalIdr, expiresAt })
    .returning()
  return payment
}

/**
 * Attempts are numbered in the order they were started ("<order number>-<n>"). Newest first by that
 * number, not created_at: that is the transaction start time, so two overlapping attempts can swap.
 */
export const newestAttemptFirst = (t: { providerOrderId: AnyColumn; createdAt: AnyColumn }) => [
  sql`coalesce(cast(substring(${t.providerOrderId} from '-([0-9]+)$') as int), 0) desc`,
  desc(t.createdAt),
]

export type PlacedOrder = { order: Order; items: OrderItem[]; payment: Payment }

/**
 * Turns the bag into an order: holds the stock, snapshots prices and costs, records the first
 * payment attempt and empties the bag, all in one transaction. Amounts always come from the database.
 * `expectedTotalIdr` is the total the customer was shown on the pay step: a staleness check only, never a price.
 * When the total computed here differs (a re-quoted fee, a changed price or voucher) it throws total_changed and
 * nothing is held or created.
 */
export async function createOrderFromCart(input: {
  cartId: string
  method: PaymentMethod
  provider: string
  expectedTotalIdr?: number
  attribution?: Record<string, string>
  now?: Date
}): Promise<PlacedOrder> {
  const now = input.now ?? new Date()
  // The shipping quote may call RajaOngkir: never inside the transaction. Priced from the bag as it is now, then
  // checked again below against the locked lines: a bag or address that changed in between sends the customer back.
  const [quoted, quotedFor] = await Promise.all([getCart(input.cartId), getCheckoutDetails(input.cartId)])
  if (!quoted?.lines.length) throw new OrderError('empty_cart')
  if (!quotedFor) throw new OrderError('no_checkout')
  const ship = await shippingFor(quotedFor, quoted.kg)

  return db.transaction(async (tx) => {
    await releaseHolds(tx, now)

    // Locking the bag first means a double submit waits here and then finds it empty.
    const [cart] = await tx.select().from(carts).where(eq(carts.id, input.cartId)).for('update')
    if (!cart) throw new OrderError('empty_cart')
    const details = cart.checkout
    if (!details) throw new OrderError('no_checkout')
    const whatsapp = normalizeWhatsapp(details.whatsapp)
    if (!whatsapp) throw new OrderError('invalid_whatsapp')

    const lines = await tx
      .select({ quantity: cartItems.quantity, variant: productVariants, product: { name: products.name, priceIdr: products.priceIdr, weightGrams: products.weightGrams } })
      .from(cartItems)
      .innerJoin(productVariants, eq(productVariants.id, cartItems.variantId))
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(and(eq(cartItems.cartId, cart.id), visible))
      .orderBy(asc(productVariants.id)) // one lock order for every checkout, so they can't deadlock
      .for('update', { of: productVariants })
    if (!lines.length) throw new OrderError('empty_cart')
    const kg = parcelKg(lines.map((l) => ({ weightGrams: l.product.weightGrams, quantity: l.quantity })))
    if (kg !== quoted.kg || !sameShipping(details, quotedFor)) throw new OrderError('courier_unavailable')

    for (const { variant: v, product: p, quantity } of lines) {
      const available = v.stock - v.reserved
      if (quantity > available) {
        throw new OrderError('insufficient_stock', { variantId: v.id, sku: v.sku, productName: p.name, size: v.size, requested: quantity, available: Math.max(0, available) })
      }
    }

    const voucher = cart.voucherCode ? await tx.query.vouchers.findFirst({ where: eq(vouchers.code, cart.voucherCode) }) : undefined
    const subtotalIdr = lines.reduce((n, l) => n + l.product.priceIdr * l.quantity, 0)
    const discountIdr = voucherDiscount(subtotalIdr, voucher, now)
    const totalIdr = orderTotal(subtotalIdr, discountIdr, ship.feeIdr)
    // The charged total is the one the customer saw: checked before any stock is held.
    if (input.expectedTotalIdr !== undefined && input.expectedTotalIdr !== totalIdr) throw new OrderError('total_changed')

    for (const { variant: v, quantity } of lines) {
      await tx.update(productVariants).set({ reserved: sql`${productVariants.reserved} + ${quantity}` }).where(eq(productVariants.id, v.id))
    }

    const customer = await upsertCustomer(tx, { name: details.name, whatsapp, email: details.email ?? null, city: details.city })

    const paymentExpiresAt = new Date(now.getTime() + paymentWindowMinutes(input.method) * MINUTE)
    const values = {
      accessToken: randomBytes(32).toString('base64url'),
      customerId: customer.id,
      contactName: details.name,
      whatsapp,
      email: details.email ?? null,
      addressLine: details.addressLine,
      district: details.district,
      city: details.city,
      province: details.province,
      postalCode: details.postalCode,
      addressNote: details.addressNote ?? null,
      destinationId: details.destinationId ?? null,
      courier: ship.courier,
      courierService: ship.name,
      shippingIdr: ship.feeIdr,
      subtotalIdr,
      discountIdr,
      voucherCode: discountIdr > 0 ? cart.voucherCode : null,
      giftWrap: cart.giftWrap,
      giftMessage: cart.giftWrap ? cart.giftMessage : null,
      totalIdr,
      paymentMethod: input.method,
      paymentExpiresAt,
      attribution: input.attribution && Object.keys(input.attribution).length ? input.attribution : null,
      createdAt: now,
    }
    const order = await insertOrder(tx, values, now)
    const orderId = order.id

    const items = await tx
      .insert(orderItems)
      .values(
        lines.map(({ variant: v, product: p, quantity }) => ({
          orderId,
          variantId: v.id,
          productName: p.name,
          size: v.size,
          sku: v.sku,
          unitPriceIdr: p.priceIdr,
          unitCostIdr: v.unitCostIdr,
          quantity,
        })),
      )
      .returning()

    const payment = await insertAttempt(tx, order, input.method, input.provider, paymentExpiresAt)
    await clearCart(cart.id, tx)
    return { order, items, payment }
  })
}

/** Whether a pending order can still take a new payment attempt (its hold hasn't lapsed). */
export function canChangePaymentMethod(order: Pick<Order, 'status' | 'createdAt' | 'paymentExpiresAt'>, now = new Date()): boolean {
  if (order.status !== 'pending_payment') return false
  if (order.paymentExpiresAt && order.paymentExpiresAt.getTime() + HOLD_GRACE_MINUTES * MINUTE < now.getTime()) return false
  return order.createdAt.getTime() + MAX_HOLD_MINUTES * MINUTE - now.getTime() >= MIN_WINDOW_MINUTES * MINUTE
}

export type PaymentAttempt = PlacedOrder & { previous: Payment | null }

/**
 * A new charge attempt for a pending order (the customer changed method or retries after a failure).
 * The hold moves to the new method's window but never past MAX_HOLD_MINUTES from the order.
 * The caller charges `payment` and should void `previous` at the gateway.
 */
export async function startPaymentAttempt(orderId: string, method: PaymentMethod, provider: string, now = new Date()): Promise<PaymentAttempt> {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId)).for('update')
    if (!order) throw new OrderError('not_found')
    if (order.status !== 'pending_payment') throw new OrderError('not_pending')
    if (!canChangePaymentMethod(order, now)) throw new OrderError('hold_expired')
    const holdEnds = order.createdAt.getTime() + MAX_HOLD_MINUTES * MINUTE
    const expiresAt = new Date(Math.min(now.getTime() + paymentWindowMinutes(method) * MINUTE, holdEnds))

    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.variantId))
    const [previous] = await tx.select().from(payments).where(eq(payments.orderId, order.id)).orderBy(...newestAttemptFirst(payments)).limit(1)
    const payment = await insertAttempt(tx, order, method, provider, expiresAt)
    const [updated] = await tx.update(orders).set({ paymentMethod: method, paymentExpiresAt: expiresAt }).where(eq(orders.id, order.id)).returning()
    return { order: updated, items, payment, previous: previous ?? null }
  })
}

export type ChargeData = Partial<Pick<Payment, 'providerRef' | 'vaNumber' | 'qrString' | 'actionUrl' | 'details' | 'raw' | 'expiresAt'>>

/** Stores what the gateway returned for a charge: VA number, QR string, links. */
export async function recordCharge(paymentId: string, data: ChargeData): Promise<void> {
  await db.update(payments).set(data).where(eq(payments.id, paymentId))
}

/**
 * Lets one poll per 10 s ask the gateway about a pending attempt. The claim itself is the throttle, so it
 * holds even when the gateway answers nothing (an unopened Snap page) and across concurrent tabs.
 */
export async function claimPaymentCheck(paymentId: string): Promise<boolean> {
  const claimed = await db
    .update(payments)
    .set({ updatedAt: sql`now()` })
    .where(and(eq(payments.id, paymentId), eq(payments.status, 'pending'), sql`${payments.updatedAt} < now() - interval '10 seconds'`))
    .returning({ id: payments.id })
  return claimed.length > 0
}

/** Closes a still-pending attempt: 'failure' when the charge call failed, 'cancel' when we voided it. */
export async function closePaymentAttempt(paymentId: string, status: 'failure' | 'cancel', raw?: Record<string, unknown>): Promise<void> {
  await db
    .update(payments)
    .set({ status, ...(raw ? { raw } : {}) })
    .where(and(eq(payments.id, paymentId), eq(payments.status, 'pending')))
}

export type OrderDetail = Order & {
  items: (OrderItem & { image: string | null; slug: string | null })[]
  payments: Payment[] // newest attempt first
}

/** Server-only: includes the access token and unit costs. Shape it before it reaches a page. */
export async function getOrderByNumber(number: string): Promise<OrderDetail | null> {
  const row = await db.query.orders.findFirst({
    where: eq(orders.number, number),
    with: {
      items: { orderBy: [asc(orderItems.sku)], with: { variant: { columns: { id: true }, with: { product: { columns: { slug: true, images: true } } } } } },
      payments: { orderBy: (p) => newestAttemptFirst(p) },
    },
  })
  if (!row) return null
  return {
    ...row,
    items: row.items.map(({ variant, ...i }) => ({ ...i, image: variant?.product.images[0] ?? null, slug: variant?.product.slug ?? null })),
  }
}

// ---- State transitions ------------------------------------------------------------------------

/** Ends the hold on matching pending orders and gives their reserved stock back. Returns how many. */
export async function endHolds(tx: Tx, to: 'expired' | 'cancelled', where: SQL): Promise<number> {
  const ended = await tx
    .update(orders)
    .set({ status: to })
    .where(and(eq(orders.status, 'pending_payment'), where))
    .returning({ id: orders.id })
  if (!ended.length) return 0
  const held = await tx
    .select({ variantId: orderItems.variantId, qty: sql<number>`sum(${orderItems.quantity})::int` })
    .from(orderItems)
    .where(and(inArray(orderItems.orderId, ended.map((o) => o.id)), isNotNull(orderItems.variantId)))
    .groupBy(orderItems.variantId)
    .orderBy(asc(orderItems.variantId))
  for (const h of held) {
    // greatest(): one inconsistent row must never make every later checkout fail.
    await tx
      .update(productVariants)
      .set({ reserved: sql`greatest(${productVariants.reserved} - ${h.qty}, 0)` })
      .where(eq(productVariants.id, h.variantId!))
  }
  return ended.length
}

const releaseHolds = (tx: Tx, now: Date) => endHolds(tx, 'expired', lt(orders.paymentExpiresAt, new Date(now.getTime() - HOLD_GRACE_MINUTES * MINUTE)))

/** Expires pending orders whose payment window closed more than HOLD_GRACE_MINUTES ago. Safe for a cron. */
export async function releaseExpiredHolds(now = new Date()): Promise<number> {
  return db.transaction((tx) => releaseHolds(tx, now))
}

/** pending_payment → expired, releasing the hold. False when the order wasn't pending. */
export async function expireOrder(orderId: string): Promise<boolean> {
  return (await db.transaction((tx) => endHolds(tx, 'expired', eq(orders.id, orderId)))) > 0
}

const FULFILMENT: OrderStatus[] = ['paid', 'packed', 'shipped', 'delivered']

/**
 * What the gateway reported. grossIdr must match the attempt before it counts as paid: a number that
 * differs, or null (the gateway sent none), is an amount_mismatch. Only leaving it out skips the check.
 */
export type PaymentInfo = { providerRef?: string | null; raw?: Record<string, unknown>; grossIdr?: number | null; now?: Date }
type Locked = { order: Order; payment: Payment; isLatest: boolean; info: PaymentInfo; seen: { providerRef: string | null; raw: Record<string, unknown> | null } }

/** Loads and locks the order (then the payment) behind a provider order id. */
async function withPayment<T>(providerOrderId: string, info: PaymentInfo, fn: (tx: Tx, l: Locked) => Promise<T>): Promise<T | 'not_found'> {
  return db.transaction(async (tx) => {
    const found = await tx.query.payments.findFirst({ where: eq(payments.providerOrderId, providerOrderId), columns: { orderId: true } })
    if (!found) return 'not_found' as const
    const [order] = await tx.select().from(orders).where(eq(orders.id, found.orderId)).for('update')
    const [payment] = await tx.select().from(payments).where(eq(payments.providerOrderId, providerOrderId)).for('update')
    const [latest] = await tx.select({ id: payments.id }).from(payments).where(eq(payments.orderId, order.id)).orderBy(...newestAttemptFirst(payments)).limit(1)
    const seen = { providerRef: info.providerRef ?? payment.providerRef, raw: info.raw ?? payment.raw }
    return fn(tx, { order, payment, isLatest: latest.id === payment.id, info, seen })
  })
}

export const orderItemsFor = (tx: Tx, orderId: string) => tx.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.variantId))

export async function recordSale(tx: Tx, orderId: string, items: OrderItem[], fromHold: boolean, sign: 1 | -1 = 1, note?: string) {
  const sold = items.filter((i) => i.variantId)
  for (const i of sold) {
    const qty = sign * i.quantity
    await tx
      .update(productVariants)
      .set({
        stock: sql`${productVariants.stock} - ${qty}`,
        ...(fromHold ? { reserved: sql`greatest(${productVariants.reserved} - ${qty}, 0)` } : {}),
      })
      .where(eq(productVariants.id, i.variantId!))
  }
  if (sold.length) {
    await tx
      .insert(stockMovements)
      .values(sold.map((i) => ({ variantId: i.variantId!, delta: -sign * i.quantity, reason: 'sale' as const, unitCostIdr: i.unitCostIdr, orderId, note })))
  }
}

async function flagRefund(tx: Tx, payment: Payment): Promise<'needs_refund'> {
  await tx
    .update(payments)
    .set({ details: { ...payment.details, needsRefund: true } })
    .where(eq(payments.id, payment.id))
  return 'needs_refund'
}

export type PaidOutcome = 'paid' | 'already_paid' | 'needs_refund' | 'amount_mismatch'

async function settle(tx: Tx, { order, payment, info, seen }: Locked): Promise<PaidOutcome> {
  if (payment.status === 'settlement' || payment.status === 'refund') return 'already_paid'
  if (info.grossIdr !== undefined && info.grossIdr !== payment.grossIdr) {
    await tx.update(payments).set({ raw: seen.raw }).where(eq(payments.id, payment.id))
    return 'amount_mismatch' // never mark paid for a different amount; keep the payload for reconciliation
  }
  const now = info.now ?? new Date()
  await tx.update(payments).set({ ...seen, status: 'settlement' }).where(eq(payments.id, payment.id))

  const [paidBefore] = await tx
    .select({ id: payments.id })
    .from(payments)
    .where(and(eq(payments.orderId, order.id), ne(payments.id, payment.id), inArray(payments.status, ['settlement', 'refund'])))
    .limit(1)
  if (paidBefore) return flagRefund(tx, payment) // paid twice, e.g. an old VA after switching to QRIS

  const items = await orderItemsFor(tx, order.id)
  const paid = { status: 'paid' as const, paidAt: now, paymentMethod: payment.method }

  if (order.status === 'pending_payment') {
    const [won] = await tx.update(orders).set(paid).where(and(eq(orders.id, order.id), eq(orders.status, 'pending_payment'))).returning({ id: orders.id })
    if (!won) return 'already_paid'
    await recordSale(tx, order.id, items, true)
    return 'paid'
  }

  if (order.status === 'expired') {
    // Late money: fulfil from free stock if it's still there, otherwise it goes back to the customer.
    const ids = items.map((i) => i.variantId).filter((id): id is string => !!id)
    const stock = ids.length ? await tx.select().from(productVariants).where(inArray(productVariants.id, ids)).orderBy(asc(productVariants.id)).for('update') : []
    const free = new Map(stock.map((v) => [v.id, v.stock - v.reserved]))
    const fulfillable = items.every((i) => i.variantId && (free.get(i.variantId) ?? 0) >= i.quantity)
    if (!fulfillable) return flagRefund(tx, payment)
    const [won] = await tx.update(orders).set(paid).where(and(eq(orders.id, order.id), eq(orders.status, 'expired'))).returning({ id: orders.id })
    if (!won) return flagRefund(tx, payment)
    await recordSale(tx, order.id, items, false)
    return 'paid'
  }

  return flagRefund(tx, payment) // cancelled, refunded, or already paid some other way
}

/** pending_payment (or a stale expired order) → paid for the attempt with this provider order id. */
export async function markOrderPaid(providerOrderId: string, info: PaymentInfo = {}): Promise<PaidOutcome | 'not_found'> {
  return withPayment(providerOrderId, info, settle)
}

/** Gateway statuses we act on (Midtrans transaction_status, with capture already folded into settlement). */
export type PaymentEvent = 'pending' | 'settlement' | 'deny' | 'cancel' | 'expire' | 'failure' | 'refund' | 'partial_refund'
export type PaymentOutcome = PaidOutcome | 'expired' | 'cancelled' | 'failed' | 'reversed' | 'refunded' | 'partially_refunded' | 'unchanged' | 'not_found'

/**
 * Applies a verified gateway status to the attempt and its order. Idempotent: replays, out-of-order
 * notifications and events for superseded attempts only touch the payment row (or nothing).
 */
export async function applyPaymentEvent(providerOrderId: string, event: PaymentEvent, info: PaymentInfo = {}): Promise<PaymentOutcome> {
  return withPayment(providerOrderId, info, async (tx, l): Promise<PaymentOutcome> => {
    const { order, payment, isLatest, seen } = l
    const setPayment = (patch: Partial<Payment>) => tx.update(payments).set({ ...seen, ...patch }).where(eq(payments.id, payment.id))

    switch (event) {
      case 'settlement':
        return settle(tx, l)

      case 'pending':
        // Statuses are re-fetched from the gateway, so pending after deny means the customer is retrying.
        if (payment.status === 'pending' || payment.status === 'deny' || payment.status === 'failure') await setPayment({ status: 'pending' })
        return 'unchanged'

      case 'deny':
      case 'cancel':
      case 'expire':
      case 'failure': {
        if (payment.status === 'settlement') {
          if (event === 'expire' || event === 'failure') return 'unchanged'
          // Reversal (Permata / Mandiri bill can turn settlement into deny) or a voided card capture:
          // the money went back, so undo the sale unless another attempt paid or it already shipped.
          const { needsRefund: _, ...details } = payment.details ?? {}
          const [otherPaid] = await tx
            .select({ id: payments.id })
            .from(payments)
            .where(and(eq(payments.orderId, order.id), ne(payments.id, payment.id), eq(payments.status, 'settlement')))
            .limit(1)
          const [cancelled] = otherPaid
            ? []
            : await tx
                .update(orders)
                .set({ status: 'cancelled' })
                .where(and(eq(orders.id, order.id), eq(orders.status, 'paid')))
                .returning({ id: orders.id })
          if (cancelled) await recordSale(tx, order.id, await orderItemsFor(tx, order.id), false, -1, 'payment reversed')
          // Already packed or shipped: the goods are moving for money that went back, so a person has to look.
          const inMotion = !otherPaid && !cancelled && ['packed', 'shipped', 'delivered'].includes(order.status)
          await setPayment({ status: event, details: { ...details, reversed: true, ...(inMotion ? { needsReview: true } : {}) } })
          return 'reversed'
        }
        if (payment.status !== 'pending' && payment.status !== 'deny' && payment.status !== 'failure') return 'unchanged'
        await setPayment({ status: event })
        if (!isLatest || order.status !== 'pending_payment') return 'unchanged'
        if (event === 'expire') return (await endHolds(tx, 'expired', eq(orders.id, order.id))) ? 'expired' : 'unchanged'
        if (event === 'cancel') return (await endHolds(tx, 'cancelled', eq(orders.id, order.id))) ? 'cancelled' : 'unchanged'
        return 'failed' // deny / failure: the order keeps its hold so the customer can pick another method
      }

      case 'refund':
      case 'partial_refund': {
        if (payment.status !== 'settlement' && payment.status !== 'refund') return 'unchanged'
        await setPayment({ status: 'refund' })
        if (event === 'partial_refund') return 'partially_refunded'
        await tx
          .update(orders)
          .set({ status: 'refunded' })
          .where(and(eq(orders.id, order.id), inArray(orders.status, FULFILMENT)))
        return 'refunded'
      }
    }
  })
}
