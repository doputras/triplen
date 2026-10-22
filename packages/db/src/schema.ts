import { relations, sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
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
export const stockReason = pgEnum('stock_reason', ['restock', 'sale', 'adjustment', 'return'])
export const staffRole = pgEnum('staff_role', ['owner', 'admin', 'marketing', 'sales', 'support', 'fulfillment', 'finance', 'accountant'])
export const orderChannel = pgEnum('order_channel', ['website', 'whatsapp', 'instagram', 'shopee', 'tokopedia', 'offline'])
export const collectionStatus = pgEnum('collection_status', ['draft', 'live'])
export const partnerKind = pgEnum('partner_kind', ['tailor', 'supplier'])
export const materialKind = pgEnum('material_kind', ['fabric', 'trim', 'accessory'])
export const materialUnit = pgEnum('material_unit', ['m', 'pcs'])
export const materialReason = pgEnum('material_reason', ['purchase', 'production', 'adjustment', 'return'])
// Kain → Potong → Jahit → QC & label. Production orders only track progress: they never move stock.
export const poStage = pgEnum('po_stage', ['fabric', 'cutting', 'sewing', 'qc', 'done', 'cancelled'])

const createdAt = () => timestamp({ withTimezone: true }).notNull().defaultNow()
const updatedAt = () =>
  timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())

// A launch ("edisi"): its sets reach the store only once the collection is live.
export const collections = pgTable('collections', {
  id: uuid().primaryKey().defaultRandom(),
  slug: text().notNull().unique(),
  number: text().notNull(), // "01", the edition N° on its coupon card
  name: text().notNull(),
  eyebrow: text().notNull(), // "Untuk malam hujan"
  headline: text().notNull(), // "Satin plum yang jatuh"
  headlineAccent: text(), // "pelan.", rendered italic after the headline
  blurb: text(), // the home banner's short paragraph
  ctaLabel: text().notNull().default('Lihat koleksi'),
  image: text().notNull(),
  status: collectionStatus().notNull().default('draft'),
  sortOrder: integer().notNull().default(0), // store order, ascending
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const products = pgTable(
  'products',
  {
    id: uuid().primaryKey().defaultRandom(),
    slug: text().notNull().unique(),
    collectionId: uuid().references(() => collections.id, { onDelete: 'set null' }),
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
    weightGrams: integer().notNull().default(300), // one packed set, for shipping rates
    sortOrder: integer().notNull().default(0),
    status: productStatus().notNull().default('active'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    check('products_price_positive', sql`${t.priceIdr} > 0`),
    check('products_weight_range', sql`${t.weightGrams} between 50 and 5000`),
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
  courier: string // RajaOngkir courier code (jne, jnt, sicepat…) or gosend
  service?: string // that courier's service code: "REG", "YES". Older saved bags have none: the courier's first option.
  destinationId?: string // RajaOngkir destination id, picked in the address search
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
    channel: orderChannel().notNull().default('website'), // anything but website was entered by staff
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
    destinationId: text(), // RajaOngkir destination id
    courier: text().notNull(), // RajaOngkir courier code (jne, jnt, sicepat…), gosend, or other (staff typed it)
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

// ---- Production: tailors, suppliers, materials, recipes, production orders ---------------------

export const partners = pgTable(
  'partners',
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: partnerKind().notNull(),
    name: text().notNull(),
    contactName: text(),
    whatsapp: text(), // digits only, 62 prefix
    area: text(), // "Cigondewah"
    note: text(),
    active: boolean().notNull().default(true), // deactivated, never deleted: POs and movements point here
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [uniqueIndex('partners_kind_name').on(t.kind, t.name)],
)

// Fabric, trim and accessories. Quantities in metres or pieces, two decimals.
export const materials = pgTable(
  'materials',
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull().unique(),
    kind: materialKind().notNull(),
    unit: materialUnit().notNull(),
    swatch: text(), // PatternSwatch key, #hex, or a fabric photo URL; a set shows its main fabric's swatch
    onHand: numeric({ precision: 12, scale: 2, mode: 'number' }).notNull().default(0),
    unitCostIdr: integer().notNull().default(0), // weighted average cost per unit
    reorderBelow: numeric({ precision: 12, scale: 2, mode: 'number' }),
    supplierId: uuid().references(() => partners.id, { onDelete: 'set null' }),
    note: text(),
    active: boolean().notNull().default(true),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [check('materials_on_hand_nonneg', sql`${t.onHand} >= 0`)],
)

// Material ledger, like stock_movements. No cascade: a material with history can't be deleted.
export const materialMovements = pgTable(
  'material_movements',
  {
    id: uuid().primaryKey().defaultRandom(),
    materialId: uuid()
      .notNull()
      .references(() => materials.id),
    delta: numeric({ precision: 12, scale: 2, mode: 'number' }).notNull(),
    reason: materialReason().notNull(),
    unitCostIdr: integer(),
    partnerId: uuid().references(() => partners.id, { onDelete: 'set null' }), // supplier (purchase) or tailor (production)
    productionOrderId: uuid().references(() => productionOrders.id, { onDelete: 'set null' }),
    note: text(),
    createdAt: createdAt(),
  },
  (t) => [index('material_movements_material').on(t.materialId, t.createdAt), check('material_movements_delta_nonzero', sql`${t.delta} <> 0`)],
)

// A set's recipe: how much of each material one piece of each size uses.
export const productMaterials = pgTable(
  'product_materials',
  {
    productId: uuid()
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    materialId: uuid()
      .notNull()
      .references(() => materials.id),
    size: size().notNull(),
    quantity: numeric({ precision: 10, scale: 3, mode: 'number' }).notNull(),
    isMain: boolean().notNull().default(false), // the main fabric: its swatch is the set's swatch on the store
  },
  (t) => [
    primaryKey({ columns: [t.productId, t.materialId, t.size] }),
    uniqueIndex('product_materials_one_main').on(t.productId, t.size).where(sql`${t.isMain}`),
    check('product_materials_qty_positive', sql`${t.quantity} > 0`),
  ],
)

export const productionOrders = pgTable(
  'production_orders',
  {
    id: uuid().primaryKey().defaultRandom(),
    number: text().notNull().unique(), // PO-2610-03: year, month, sequence within the month
    productId: uuid()
      .notNull()
      .references(() => products.id),
    tailorId: uuid()
      .notNull()
      .references(() => partners.id),
    quantities: jsonb().$type<Partial<Record<Size, number>>>().notNull(),
    stage: poStage().notNull().default('fabric'),
    feePerPieceIdr: integer(),
    dueDate: date({ mode: 'string' }),
    note: text(),
    finishedAt: timestamp({ withTimezone: true }),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('production_orders_stage').on(t.stage, t.createdAt)],
)

// RajaOngkir answers, cached to stay inside the daily quota: rates for 24h, destination searches for 7 days.
export const shippingCache = pgTable('shipping_cache', {
  key: text().primaryKey(), // "rate:<origin>:<destination>:<kg>" or "search:<query>"
  data: jsonb().notNull(),
  fetchedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
})

export const staff = pgTable('staff', {
  id: uuid().primaryKey().defaultRandom(),
  authUserId: uuid().unique(), // Supabase Auth user id
  email: text().notNull().unique(),
  name: text().notNull(),
  role: staffRole().notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
})

export const collectionsRelations = relations(collections, ({ many }) => ({ products: many(products) }))
export const productsRelations = relations(products, ({ many, one }) => ({
  variants: many(productVariants),
  materials: many(productMaterials),
  collection: one(collections, { fields: [products.collectionId], references: [collections.id] }),
}))
export const partnersRelations = relations(partners, ({ many }) => ({ materials: many(materials), productionOrders: many(productionOrders) }))
export const materialsRelations = relations(materials, ({ many, one }) => ({
  supplier: one(partners, { fields: [materials.supplierId], references: [partners.id] }),
  movements: many(materialMovements),
  usedIn: many(productMaterials),
}))
export const materialMovementsRelations = relations(materialMovements, ({ one }) => ({
  material: one(materials, { fields: [materialMovements.materialId], references: [materials.id] }),
  partner: one(partners, { fields: [materialMovements.partnerId], references: [partners.id] }),
  productionOrder: one(productionOrders, { fields: [materialMovements.productionOrderId], references: [productionOrders.id] }),
}))
export const productMaterialsRelations = relations(productMaterials, ({ one }) => ({
  product: one(products, { fields: [productMaterials.productId], references: [products.id] }),
  material: one(materials, { fields: [productMaterials.materialId], references: [materials.id] }),
}))
export const productionOrdersRelations = relations(productionOrders, ({ one }) => ({
  product: one(products, { fields: [productionOrders.productId], references: [products.id] }),
  tailor: one(partners, { fields: [productionOrders.tailorId], references: [partners.id] }),
}))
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
export type OrderChannel = (typeof orderChannel.enumValues)[number]
export type Collection = typeof collections.$inferSelect
export type Partner = typeof partners.$inferSelect
export type Material = typeof materials.$inferSelect
export type MaterialMovement = typeof materialMovements.$inferSelect
export type ProductMaterial = typeof productMaterials.$inferSelect
export type ProductionOrder = typeof productionOrders.$inferSelect
export type PoStage = (typeof poStage.enumValues)[number]
export const SIZES = size.enumValues
