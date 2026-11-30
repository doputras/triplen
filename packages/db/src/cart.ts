import { and, asc, eq, inArray } from 'drizzle-orm'
import { visible } from './catalog'
import { db, type Tx } from './client'
import { voucherDiscount, voucherProblem, type VoucherProblem } from './pricing'
import { cartItems, carts, productVariants, products, vouchers, type Size } from './schema'
import { parcelKg } from './shipping'

// The bag is server-owned: prices always come from the database, never from the browser.

export const MAX_PER_LINE = 10
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const isUuid = (s: string | null | undefined): s is string => !!s && UUID.test(s)

export class CartError extends Error {
  constructor(public code: 'not_found' | 'sold_out' | 'limit') {
    super(code)
  }
}

export type CartLine = {
  id: string
  quantity: number
  maxQuantity: number // min(10, available)
  variant: { id: string; size: Size; sku: string; available: number }
  product: { id: string; slug: string; name: string; number: string; inside: string; cutLine: string; swatch: string; images: string[]; priceIdr: number; weightGrams: number }
  lineTotalIdr: number
}

export type CartView = {
  id: string
  lines: CartLine[]
  count: number
  giftWrap: boolean
  giftMessage: string | null
  voucher: { code: string; discountIdr: number; problem: VoucherProblem | null; minSubtotalIdr: number } | null
  subtotalIdr: number
  discountIdr: number
  totalBeforeShippingIdr: number
  /** Parcel weight couriers bill: whole kg, packaging included. */
  kg: number
}

export async function createCart(): Promise<string> {
  const [c] = await db.insert(carts).values({}).returning({ id: carts.id })
  return c.id
}

export async function getCart(cartId: string | null | undefined): Promise<CartView | null> {
  if (!isUuid(cartId)) return null
  const cart = await db.query.carts.findFirst({
    where: eq(carts.id, cartId),
    with: {
      voucher: true,
      items: { orderBy: [asc(cartItems.createdAt)], with: { variant: { with: { product: true } } } },
    },
  })
  if (!cart) return null

  // A set whose edition went back to draft leaves existing bags too.
  const ids = [...new Set(cart.items.map((i) => i.variant.productId))]
  const shown = new Set(ids.length ? (await db.select({ id: products.id }).from(products).where(and(visible, inArray(products.id, ids)))).map((p) => p.id) : [])
  const lines: CartLine[] = cart.items
    .filter((i) => shown.has(i.variant.productId))
    .map((i) => {
      const { product: p, ...v } = i.variant
      const available = Math.max(0, v.stock - v.reserved)
      return {
        id: i.id,
        quantity: i.quantity,
        maxQuantity: Math.min(MAX_PER_LINE, available),
        variant: { id: v.id, size: v.size, sku: v.sku, available },
        product: { id: p.id, slug: p.slug, name: p.name, number: p.number, inside: p.inside, cutLine: p.cutLine, swatch: p.swatch, images: p.images, priceIdr: p.priceIdr, weightGrams: p.weightGrams },
        lineTotalIdr: p.priceIdr * i.quantity,
      }
    })

  const subtotalIdr = lines.reduce((n, l) => n + l.lineTotalIdr, 0)
  const discountIdr = voucherDiscount(subtotalIdr, cart.voucher)
  return {
    id: cart.id,
    lines,
    count: lines.reduce((n, l) => n + l.quantity, 0),
    giftWrap: cart.giftWrap,
    giftMessage: cart.giftMessage,
    voucher: cart.voucher ? { code: cart.voucher.code, discountIdr, problem: voucherProblem(subtotalIdr, cart.voucher), minSubtotalIdr: cart.voucher.minSubtotalIdr } : null,
    subtotalIdr,
    discountIdr,
    totalBeforeShippingIdr: subtotalIdr - discountIdr,
    kg: parcelKg(lines.map((l) => ({ weightGrams: l.product.weightGrams, quantity: l.quantity }))),
  }
}

async function availableFor(variantId: string): Promise<number> {
  const [v] = await db
    .select({ stock: productVariants.stock, reserved: productVariants.reserved })
    .from(productVariants)
    .innerJoin(products, eq(products.id, productVariants.productId))
    .where(and(eq(productVariants.id, variantId), visible))
  if (!v) throw new CartError('not_found')
  return Math.max(0, v.stock - v.reserved)
}

/** Adds a set to the bag. Availability here is advisory; stock is reserved when the order is placed. */
export async function addItem(cartId: string, variantId: string, quantity = 1): Promise<void> {
  const available = await availableFor(variantId)
  if (available === 0) throw new CartError('sold_out')
  const existing = await db.query.cartItems.findFirst({ where: and(eq(cartItems.cartId, cartId), eq(cartItems.variantId, variantId)) })
  const next = (existing?.quantity ?? 0) + quantity
  if (next > Math.min(MAX_PER_LINE, available)) throw new CartError('limit')
  await db
    .insert(cartItems)
    .values({ cartId, variantId, quantity: next })
    .onConflictDoUpdate({ target: [cartItems.cartId, cartItems.variantId], set: { quantity: next } })
}

/** Quantity 0 removes the line. */
export async function setItemQuantity(cartId: string, itemId: string, quantity: number): Promise<void> {
  if (quantity <= 0) return removeItem(cartId, itemId)
  const item = await db.query.cartItems.findFirst({ where: and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId)) })
  if (!item) throw new CartError('not_found')
  if (quantity > Math.min(MAX_PER_LINE, await availableFor(item.variantId))) throw new CartError('limit')
  await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, itemId))
}

export async function removeItem(cartId: string, itemId: string): Promise<void> {
  await db.delete(cartItems).where(and(eq(cartItems.id, itemId), eq(cartItems.cartId, cartId)))
}

export async function setGift(cartId: string, giftWrap: boolean, giftMessage: string | null): Promise<void> {
  await db
    .update(carts)
    .set({ giftWrap, giftMessage: giftWrap ? giftMessage?.trim().slice(0, 200) || null : null })
    .where(eq(carts.id, cartId))
}

export type ApplyVoucherResult = { ok: true } | { ok: false; reason: 'unknown' | VoucherProblem; minSubtotalIdr?: number }

export async function applyVoucher(cartId: string, rawCode: string): Promise<ApplyVoucherResult> {
  const code = rawCode.trim().toUpperCase()
  const voucher = code ? await db.query.vouchers.findFirst({ where: eq(vouchers.code, code) }) : undefined
  if (!voucher) return { ok: false, reason: 'unknown' }
  const cart = await getCart(cartId)
  const problem = voucherProblem(cart?.subtotalIdr ?? 0, voucher)
  if (problem) return { ok: false, reason: problem, ...(problem === 'min_subtotal' ? { minSubtotalIdr: voucher.minSubtotalIdr } : {}) }
  await db.update(carts).set({ voucherCode: code }).where(eq(carts.id, cartId))
  return { ok: true }
}

export async function removeVoucher(cartId: string): Promise<void> {
  await db.update(carts).set({ voucherCode: null }).where(eq(carts.id, cartId))
}

/** Empties the bag after an order is placed. Pass the order transaction so both commit together. */
export async function clearCart(cartId: string, tx: Tx | typeof db = db): Promise<void> {
  await tx.delete(cartItems).where(eq(cartItems.cartId, cartId))
  await tx.update(carts).set({ voucherCode: null, giftWrap: false, giftMessage: null }).where(eq(carts.id, cartId))
}
