import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'

// Money is whole Rupiah in integer columns (*_idr). Rupiah has no minor unit in practice.

export const pattern = pgEnum('pattern', ['gingham', 'dot', 'stripe', 'satin', 'dress'])
export const size = pgEnum('size', ['S', 'M', 'L', 'XL', 'XXL'])
export const productStatus = pgEnum('product_status', ['active', 'draft', 'archived'])
export const orderStatus = pgEnum('order_status', [
  'pending_payment',
  'paid',
  'packed',
  'shipped',
  'delivered',
  'expired',
  'cancelled',
  'refunded',
])
// Mirrors Midtrans transaction_status (pending → settlement | expire | deny | cancel), plus refund/failure.
export const paymentStatus = pgEnum('payment_status', ['pending', 'settlement', 'expire', 'deny', 'cancel', 'refund', 'failure'])
export const courier = pgEnum('courier', ['gosend', 'sicepat', 'jne', 'jnt'])
export const stockReason = pgEnum('stock_reason', ['restock', 'sale', 'adjustment', 'return'])
export const staffRole = pgEnum('staff_role', ['owner', 'admin', 'marketing', 'sales', 'support', 'fulfillment', 'finance', 'accountant'])

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow()
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

export const products = pgTable(
  'products',
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    number: text().notNull(), // "04", the N° printed on the hang tag
    name: text().notNull(),
    pattern: pattern().notNull(),
    swatch: text().notNull(), // PatternSwatch key: sky | sage | dot | stripe | satin | paisley
    cutLine: text().notNull(), // eyebrow line, e.g. "SHORT SLEEVE · LONG LEGS"
    inside: text().notNull(), // "Atasan lengan pendek + celana panjang"
    description: text().notNull(),
    fabric: text().notNull(),
    priceIdr: integer().notNull(),
    compareAtIdr: integer(),
    isNew: boolean().notNull().default(false),
    isLimited: boolean().notNull().default(false),
    comfortCool: smallint().notNull(), // "Sejuk" 1–5
    comfortSoft: smallint().notNull(), // "Lembut" 1–5
    comfortDrape: smallint().notNull(), // "Jatuh" 1–5
    images: jsonb().$type<string[]>().notNull().default([]),
    sortOrder: integer().notNull().default(0),
    status: productStatus().notNull().default('active'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('products_price_positive', sql`${t.priceIdr} > 0`),
    check(
      'products_comfort_range',
      sql`${t.comfortCool} between 1 and 5 and ${t.comfortSoft} between 1 and 5 and ${t.comfortDrape} between 1 and 5`,
    ),
  ],
)

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid().primaryKey().defaultRandom(),
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    size: size().notNull(),
    sku: text().notNull().unique(), // TN-<PATTERN>-<CUT>-<SIZE>
    stock: integer().notNull().default(0), // on hand
    reserved: integer().notNull().default(0), // held by unpaid orders
    unitCostIdr: integer().notNull().default(0), // weighted average cost, for COGS
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    uniqueIndex('product_variants_product_size').on(t.productId, t.size),
    check('variants_stock_nonneg', sql`${t.stock} >= 0`),
    // The database refuses to oversell: holds can never exceed what is on hand.
    check('variants_reserved_valid', sql`${t.reserved} >= 0 and ${t.reserved} <= ${t.stock}`),
  ],
)

export const vouchers = pgTable(
  'vouchers',
  {
    code: text().primaryKey(), // stored uppercase
    percentOff: smallint(),
    amountOffIdr: integer(),
    minSubtotalIdr: integer().notNull().default(0),
    active: boolean().notNull().default(true),
    expiresAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
  },
  (t) => [check('vouchers_one_kind', sql`(${t.percentOff} is null) <> (${t.amountOffIdr} is null)`)],
)

export const carts = pgTable('carts', {
  id: uuid().primaryKey().defaultRandom(),
  giftWrap: boolean().notNull().default(false),
  giftMessage: text(),
  voucherCode: text().references(() => vouchers.code, { onDelete: 'set null' }),
  checkout: jsonb().$type<CheckoutDetails>(), // contact + address + courier, saved between checkout steps
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export type CheckoutDetails = {
  name: string
  whatsapp: string
  email?: string
  addressLine: string
  district: string
  city: string
  province: string
  postalCode: string
  addressNote?: string
  courier: 'gosend' | 'sicepat' | 'jne' | 'jnt'
}

export const cartItems = pgTable(
  'cart_items',
  {
    id: uuid().primaryKey().defaultRandom(),
    cartId: uuid()
      .notNull()
      .references(() => carts.id, { onDelete: 'cascade' }),
    variantId: uuid()
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    quantity: integer().notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex('cart_items_cart_variant').on(t.cartId, t.variantId),
    check('cart_items_qty', sql`${t.quantity} between 1 and 10`),
  ],
)

export const customers = pgTable('customers', {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull(),
  whatsapp: text().notNull().unique(), // digits only, 62 prefix: 6281234567890
  email: text(),
  city: text(),
  notes: text(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const orders = pgTable(
  'orders',
  {
    id: uuid().primaryKey().defaultRandom(),
    number: text().notNull().unique(), // TN-261020-7KQ4
    accessToken: text().notNull(), // secret part of the order-status link (no customer login)
    customerId: uuid().references(() => customers.id, { onDelete: 'set null' }),
    status: orderStatus().notNull().default('pending_payment'),
    contactName: text().notNull(),
    whatsapp: text().notNull(),
    email: text(),
    addressLine: text().notNull(),
    district: text().notNull(), // kecamatan
    city: text().notNull(),
    province: text().notNull(),
    postalCode: text().notNull(),
    addressNote: text(),
    courier: courier().notNull(),
    courierService: text().notNull(),
    shippingIdr: integer().notNull(),
    subtotalIdr: integer().notNull(),
    discountIdr: integer().notNull().default(0),
    voucherCode: text(),
    giftWrap: boolean().notNull().default(false),
    giftMessage: text(),
    totalIdr: integer().notNull(),
    paymentMethod: text().notNull(), // qris | va_bca | va_mandiri | gopay | card | kredivo ...
    paymentExpiresAt: timestamp({ withTimezone: true }),
    paidAt: timestamp({ withTimezone: true }),
    trackingNumber: text(), // courier resi, set when shipped
    shippedAt: timestamp({ withTimezone: true }),
    attribution: jsonb().$type<Record<string, string>>(), // utm_*, fbclid, _fbp, _fbc for Meta CAPI
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('orders_status_created').on(t.status, t.createdAt),
    check('orders_total_matches', sql`${t.totalIdr} = ${t.subtotalIdr} - ${t.discountIdr} + ${t.shippingIdr}`),
  ],
)

export const orderItems = pgTable(
  'order_items',
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    variantId: uuid().references(() => productVariants.id, { onDelete: 'set null' }),
    productName: text().notNull(), // snapshots: the order stays true if the product changes
    size: size().notNull(),
    sku: text().notNull(),
    unitPriceIdr: integer().notNull(),
    unitCostIdr: integer().notNull(),
    quantity: integer().notNull(),
  },
  (t) => [index('order_items_order').on(t.orderId), check('order_items_qty', sql`${t.quantity} > 0`)],
)

export const payments = pgTable(
  'payments',
  {
    id: uuid().primaryKey().defaultRandom(),
    orderId: uuid()
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    provider: text().notNull(), // 'midtrans' | 'mock'
    method: text().notNull(),
    providerOrderId: text().unique(), // Midtrans order_id for this attempt: "<order number>-<attempt>"
    providerRef: text(), // Midtrans transaction_id
    status: paymentStatus().notNull().default('pending'),
    grossIdr: integer().notNull(),
    vaNumber: text(),
    qrString: text(),
    actionUrl: text(), // deeplink / QR image / Snap redirect
    details: jsonb().$type<Record<string, unknown>>(),
    raw: jsonb().$type<Record<string, unknown>>(), // last provider payload, for reconciliation
    expiresAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('payments_order').on(t.orderId)],
)

// Inventory ledger: every change to on-hand stock, with the cost that drives WAC/COGS.
export const stockMovements = pgTable(
  'stock_movements',
  {
    id: uuid().primaryKey().defaultRandom(),
    variantId: uuid()
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    delta: integer().notNull(),
    reason: stockReason().notNull(),
    unitCostIdr: integer(),
    orderId: uuid().references(() => orders.id, { onDelete: 'set null' }),
    note: text(),
    createdAt: createdAt(),
  },
  (t) => [index('stock_movements_variant').on(t.variantId, t.createdAt)],
)

export const staff = pgTable('staff', {
  id: uuid().primaryKey().defaultRandom(),
  authUserId: uuid().unique(), // Supabase Auth user id
  email: text().notNull().unique(),
  name: text().notNull(),
  role: staffRole().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const productsRelations = relations(products, ({ many }) => ({ variants: many(productVariants) }))
export const productVariantsRelations = relations(productVariants, ({ one }) => ({
  product: one(products, { fields: [productVariants.productId], references: [products.id] }),
}))
export const cartsRelations = relations(carts, ({ many, one }) => ({
  items: many(cartItems),
  voucher: one(vouchers, { fields: [carts.voucherCode], references: [vouchers.code] }),
}))
export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  cart: one(carts, { fields: [cartItems.cartId], references: [carts.id] }),
  variant: one(productVariants, { fields: [cartItems.variantId], references: [productVariants.id] }),
}))
export const ordersRelations = relations(orders, ({ many, one }) => ({
  items: many(orderItems),
  payments: many(payments),
  customer: one(customers, { fields: [orders.customerId], references: [customers.id] }),
}))
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  variant: one(productVariants, { fields: [orderItems.variantId], references: [productVariants.id] }),
}))
export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, { fields: [payments.orderId], references: [orders.id] }),
}))
export const customersRelations = relations(customers, ({ many }) => ({ orders: many(orders) }))

export type Product = typeof products.$inferSelect
export type ProductVariant = typeof productVariants.$inferSelect
export type Order = typeof orders.$inferSelect
export type OrderItem = typeof orderItems.$inferSelect
export type Payment = typeof payments.$inferSelect
export type Voucher = typeof vouchers.$inferSelect
export type Customer = typeof customers.$inferSelect
export type Size = (typeof size.enumValues)[number]
export type Pattern = (typeof pattern.enumValues)[number]
export type OrderStatus = (typeof orderStatus.enumValues)[number]
export type PaymentStatus = (typeof paymentStatus.enumValues)[number]
export type Courier = (typeof courier.enumValues)[number]
export const SIZES = size.enumValues
