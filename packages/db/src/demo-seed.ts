// Sample orders for the static admin demo (scripts/admin-demo.mjs), on top of `seed.ts`.
// Only that script runs this, against its own throwaway Postgres. Names, numbers and addresses are made up.
import { randomBytes } from 'node:crypto'
import { eq, sql } from 'drizzle-orm'
import { db } from './client'
import { customers, orderItems, orders, payments, productVariants, stockMovements, type OrderStatus } from './schema'

// ponytail: fixed seed, so every demo build shows the same orders.
let s = 42
const rand = () => ((s = (s * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
const pick = <T,>(list: readonly T[]) => list[Math.floor(rand() * list.length)]

const PEOPLE = [
  ['Anisa Rahma', 'Jl. Dago No. 112', 'Coblong', 'Kota Bandung', 'Jawa Barat', '40132'],
  ['Dewi Lestari', 'Jl. Senopati No. 27', 'Kebayoran Baru', 'Jakarta Selatan', 'DKI Jakarta', '12110'],
  ['Putri Maharani', 'Jl. Raya Gubeng No. 54', 'Gubeng', 'Kota Surabaya', 'Jawa Timur', '60281'],
  ['Rania Putri', 'Jl. Setiabudi No. 8', 'Sukajadi', 'Kota Bandung', 'Jawa Barat', '40162'],
  ['Salsa Nabila', 'Jl. Kaliurang Km 5', 'Depok', 'Kabupaten Sleman', 'DI Yogyakarta', '55281'],
  ['Intan Permata', 'Jl. Sultan Agung No. 19', 'Candisari', 'Kota Semarang', 'Jawa Tengah', '50257'],
  ['Maya Sari', 'Jl. Danau Tamblingan No. 3', 'Denpasar Selatan', 'Kota Denpasar', 'Bali', '80228'],
  ['Laras Ayu', 'Jl. Ahmad Yani No. 71', 'Bekasi Selatan', 'Kota Bekasi', 'Jawa Barat', '17141'],
  ['Citra Kirana', 'Jl. Dr. Mansyur No. 40', 'Medan Baru', 'Kota Medan', 'Sumatera Utara', '20153'],
  ['Nadia Safitri', 'Jl. Ijen No. 15', 'Klojen', 'Kota Malang', 'Jawa Timur', '65119'],
  ['Fitri Handayani', 'Jl. Pajajaran No. 88', 'Bogor Tengah', 'Kota Bogor', 'Jawa Barat', '16128'],
  ['Ayu Wulandari', 'Jl. Buah Batu No. 201', 'Lengkong', 'Kota Bandung', 'Jawa Barat', '40262'],
] as const

// Newest first: fresh orders still waiting, older ones delivered.
const STATUS: OrderStatus[] = [
  'pending_payment', 'paid', 'pending_payment', 'paid', 'paid', 'packed', 'packed', 'shipped', 'shipped', 'expired',
  'shipped', 'shipped', 'delivered', 'delivered', 'delivered', 'cancelled', 'delivered', 'delivered', 'delivered', 'delivered',
  'expired', 'delivered', 'refunded', 'delivered', 'delivered', 'delivered', 'delivered', 'delivered', 'delivered', 'delivered',
]
const SOLD: OrderStatus[] = ['paid', 'packed', 'shipped', 'delivered']
const PAYMENT_STATUS = { pending_payment: 'pending', expired: 'expire', cancelled: 'cancel', refunded: 'refund' } as const
const METHODS = ['qris', 'va_bca', 'gopay', 'va_mandiri', 'shopeepay', 'card', 'qris', 'dana'] as const
const CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

async function main() {
  // It writes fake orders and stock decrements: never to a database that isn't local.
  if (!/@(localhost|127\.0\.0\.1):\d+\//.test(process.env.DATABASE_URL ?? '')) {
    throw new Error('demo-seed refuses to run: DATABASE_URL must point at localhost (the throwaway demo database).')
  }
  const variants = await db.query.productVariants.findMany({ with: { product: { columns: { name: true, priceIdr: true, status: true } } } })
  const left = new Map(variants.map((v) => [v.id, v.stock - v.reserved]))
  const customerId = new Map<string, string>()
  const now = Date.now()

  for (const [i, status] of STATUS.entries()) {
    const [name, addressLine, district, city, province, postalCode] = PEOPLE[(i * 5) % PEOPLE.length]
    const whatsapp = `628120000${String(PEOPLE.findIndex((p) => p[0] === name)).padStart(4, '0')}`
    const email = `${name.toLowerCase().replace(' ', '.')}@example.com`
    if (!customerId.has(name)) {
      const [c] = await db.insert(customers).values({ name, whatsapp, email, city }).returning({ id: customers.id })
      customerId.set(name, c.id)
    }

    const lines = Array.from({ length: rand() < 0.3 ? 2 : 1 }, () => ({ v: pick(variants.filter((v) => v.product.status === 'active')), qty: rand() < 0.15 ? 2 : 1 }))
      .filter(({ v, qty }) => (left.get(v.id) ?? 0) >= qty)
    if (!lines.length) continue
    for (const { v, qty } of lines) left.set(v.id, left.get(v.id)! - qty)

    const createdAt = new Date(now - (i * i * 1.15 + 0.3) * 3_600_000)
    const subtotalIdr = lines.reduce((sum, { v, qty }) => sum + v.product.priceIdr * qty, 0)
    const discountIdr = i % 5 === 2 && subtotalIdr >= 300000 ? Math.round(subtotalIdr * 0.1) : 0
    const bandung = city === 'Kota Bandung'
    const shippingIdr = bandung ? 25000 : 18000 + (i % 4) * 6000
    const courier = bandung ? 'gosend' : pick(['jne', 'jnt', 'sicepat'])
    const paid = SOLD.includes(status) || status === 'refunded'
    const shipped = status === 'shipped' || status === 'delivered'
    const wib = new Date(createdAt.getTime() + 7 * 3_600_000).toISOString()
    const number = `TN-${wib.slice(2, 4)}${wib.slice(5, 7)}${wib.slice(8, 10)}-${Array.from({ length: 4 }, () => pick([...CODE])).join('')}`
    const paymentMethod = METHODS[i % METHODS.length]

    const [order] = await db
      .insert(orders)
      .values({
        number,
        accessToken: randomBytes(16).toString('base64url'),
        customerId: customerId.get(name)!,
        channel: i % 7 === 3 ? 'whatsapp' : i % 9 === 5 ? 'instagram' : 'website',
        status,
        contactName: name,
        whatsapp,
        email,
        addressLine,
        district,
        city,
        province,
        postalCode,
        courier,
        courierService: { gosend: 'GoSend Same Day', jne: 'JNE REG', jnt: 'J&T EZ', sicepat: 'SiCepat REG' }[courier]!,
        shippingIdr,
        subtotalIdr,
        discountIdr,
        voucherCode: discountIdr ? 'TIDURPULAS' : null,
        giftWrap: i % 6 === 4,
        giftMessage: i % 6 === 4 ? 'Selamat ulang tahun, semoga tidurnya makin nyenyak.' : null,
        totalIdr: subtotalIdr - discountIdr + shippingIdr,
        paymentMethod,
        paymentExpiresAt: new Date(createdAt.getTime() + 24 * 3_600_000),
        paidAt: paid ? new Date(createdAt.getTime() + 4 * 60_000) : null,
        trackingNumber: shipped ? `${courier === 'gosend' ? 'GK-' : 'BDO'}${Math.floor(rand() * 1e9)}` : null,
        shippedAt: shipped ? new Date(createdAt.getTime() + 20 * 3_600_000) : null,
        createdAt,
        updatedAt: createdAt,
      })
      .returning({ id: orders.id, totalIdr: orders.totalIdr })

    await db.insert(orderItems).values(
      lines.map(({ v, qty }) => ({ orderId: order.id, variantId: v.id, productName: v.product.name, size: v.size, sku: v.sku, unitPriceIdr: v.product.priceIdr, unitCostIdr: v.unitCostIdr, quantity: qty })),
    )
    await db.insert(payments).values({
      orderId: order.id,
      provider: 'mock',
      method: paymentMethod,
      providerOrderId: `${number}-1`,
      status: SOLD.includes(status) ? 'settlement' : PAYMENT_STATUS[status as keyof typeof PAYMENT_STATUS],
      grossIdr: order.totalIdr,
      createdAt,
      updatedAt: createdAt,
    })

    // Stock follows the order: sold sets leave the shelf, unpaid ones hold it.
    for (const { v, qty } of lines) {
      if (SOLD.includes(status)) {
        await db.update(productVariants).set({ stock: sql`${productVariants.stock} - ${qty}` }).where(eq(productVariants.id, v.id))
        await db.insert(stockMovements).values({ variantId: v.id, delta: -qty, reason: 'sale', unitCostIdr: v.unitCostIdr, orderId: order.id, createdAt })
      } else if (status === 'pending_payment') {
        await db.update(productVariants).set({ reserved: sql`${productVariants.reserved} + ${qty}` }).where(eq(productVariants.id, v.id))
      }
    }
  }

  console.log(`Demo: ${STATUS.length} orders for ${customerId.size} customers.`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
