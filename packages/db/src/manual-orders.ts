import { randomBytes } from 'node:crypto'
import { and, asc, eq, inArray, ne, sql } from 'drizzle-orm'
import { isUuid } from './cart'
import { db, type Tx } from './client'
import { OrderError, endHolds, insertOrder, normalizeWhatsapp, orderItemsFor, recordSale, upsertCustomer } from './orders'
import { orderItems, orders, productVariants, products, type Order, type OrderChannel, type OrderItem } from './schema'

// Orders staff enter by hand (WhatsApp, Instagram, marketplaces, offline). Same stock rules as website orders,
// but no payment attempt and no expiry: an unpaid one holds its stock until someone marks it paid or cancels it.

export type ManualChannel = Exclude<OrderChannel, 'website'>
export type ManualOrderInput = {
  channel: ManualChannel
  contactName: string
  phone: string
  addressLine: string
  district: string
  city: string
  province: string
  postalCode: string
  addressNote?: string
  destinationId?: string
  items: { variantId: string; quantity: number; unitPriceIdr: number }[]
  discountIdr: number
  courier: string // a RajaOngkir code, gosend, or 'other'
  courierService: string // display name: "JNE REG", or the typed courier name for 'other'
  shippingIdr: number
  paymentMethod: 'transfer' | 'cash' | 'cod' | 'marketplace'
  paid: boolean
  now?: Date
}

const MARKETPLACES: OrderChannel[] = ['shopee', 'tokopedia']

export async function createManualOrder(input: ManualOrderInput): Promise<{ order: Order; items: OrderItem[] }> {
  const now = input.now ?? new Date()
  const whatsapp = normalizeWhatsapp(input.phone)
  // Marketplaces show masked numbers ("******47"): kept as typed, with no customer.
  if (!whatsapp && !MARKETPLACES.includes(input.channel)) throw new OrderError('invalid_whatsapp')

  if (input.items.some((l) => !Number.isInteger(l.quantity) || l.quantity < 1)) throw new OrderError('invalid_amount')
  const wanted = new Map<string, { quantity: number; unitPriceIdr: number }>()
  for (const l of input.items) {
    const w = wanted.get(l.variantId)
    wanted.set(l.variantId, { quantity: (w?.quantity ?? 0) + l.quantity, unitPriceIdr: l.unitPriceIdr })
  }
  if (!wanted.size) throw new OrderError('empty_cart')

  // Money and stock guards before anything is written.
  const whole = (n: number, min: number) => Number.isInteger(n) && n >= min
  const { shippingIdr, discountIdr } = input
  const subtotal = [...wanted.values()].reduce((n, w) => n + w.unitPriceIdr * w.quantity, 0)
  if (
    [...wanted.values()].some((w) => !whole(w.quantity, 1) || !whole(w.unitPriceIdr, 1)) ||
    !whole(shippingIdr, 0) ||
    !whole(discountIdr, 0) ||
    discountIdr > subtotal
  ) {
    throw new OrderError('invalid_amount')
  }

  return db.transaction(async (tx) => {
    const lines = await tx
      .select({ variant: productVariants, productName: products.name })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(inArray(productVariants.id, [...wanted.keys()]))
      .orderBy(asc(productVariants.id)) // the same lock order as checkout, so they can't deadlock
      .for('update', { of: productVariants })
    if (lines.length !== wanted.size) throw new OrderError('not_found')

    for (const { variant: v, productName } of lines) {
      const requested = wanted.get(v.id)!.quantity
      const available = v.stock - v.reserved
      if (requested > available) {
        throw new OrderError('insufficient_stock', { variantId: v.id, sku: v.sku, productName, size: v.size, requested, available: Math.max(0, available) })
      }
    }

    const subtotalIdr = lines.reduce((n, { variant: v }) => n + wanted.get(v.id)!.unitPriceIdr * wanted.get(v.id)!.quantity, 0)
    const customer = whatsapp ? await upsertCustomer(tx, { name: input.contactName, whatsapp, email: null, city: input.city }) : null

    const order = await insertOrder(
      tx,
      {
        accessToken: randomBytes(32).toString('base64url'),
        customerId: customer?.id ?? null,
        channel: input.channel,
        status: input.paid ? 'paid' : 'pending_payment',
        contactName: input.contactName,
        whatsapp: whatsapp ?? input.phone.trim(),
        addressLine: input.addressLine,
        district: input.district,
        city: input.city,
        province: input.province,
        postalCode: input.postalCode,
        addressNote: input.addressNote || null,
        destinationId: input.destinationId || null,
        courier: input.courier,
        courierService: input.courierService,
        shippingIdr: input.shippingIdr,
        subtotalIdr,
        discountIdr: input.discountIdr,
        totalIdr: subtotalIdr - input.discountIdr + input.shippingIdr,
        paymentMethod: input.paymentMethod,
        paymentExpiresAt: null, // never expires: releaseExpiredHolds skips a null
        paidAt: input.paid ? now : null,
        createdAt: now,
      },
      now,
    )

    const items = await tx
      .insert(orderItems)
      .values(
        lines.map(({ variant: v, productName }) => ({
          orderId: order.id,
          variantId: v.id,
          productName,
          size: v.size,
          sku: v.sku,
          unitPriceIdr: wanted.get(v.id)!.unitPriceIdr,
          unitCostIdr: v.unitCostIdr,
          quantity: wanted.get(v.id)!.quantity,
        })),
      )
      .returning()

    if (input.paid) {
      await recordSale(tx, order.id, items, false)
    } else {
      for (const i of items) {
        await tx.update(productVariants).set({ reserved: sql`${productVariants.reserved} + ${i.quantity}` }).where(eq(productVariants.id, i.variantId!))
      }
    }
    return { order, items }
  })
}

const pendingManual = (idOrNumber: string) =>
  and(isUuid(idOrNumber) ? eq(orders.id, idOrNumber) : eq(orders.number, idOrNumber), eq(orders.status, 'pending_payment'), ne(orders.channel, 'website'))

/** Pending manual order → paid; its hold becomes a sale. False when it isn't a pending manual order (so a second call changes nothing). */
export async function markManualOrderPaid(idOrNumber: string, now = new Date()): Promise<boolean> {
  return db.transaction(async (tx: Tx) => {
    const [won] = await tx.update(orders).set({ status: 'paid', paidAt: now }).where(pendingManual(idOrNumber)).returning({ id: orders.id })
    if (!won) return false
    await recordSale(tx, won.id, await orderItemsFor(tx, won.id), true)
    return true
  })
}

/** Pending manual order → cancelled, releasing its hold. False when it isn't a pending manual order. */
export async function cancelManualOrder(idOrNumber: string): Promise<boolean> {
  return (await db.transaction((tx) => endHolds(tx, 'cancelled', pendingManual(idOrNumber)!))) > 0
}
