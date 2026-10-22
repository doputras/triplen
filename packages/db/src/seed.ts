// Sample catalog for development: `pnpm db:seed` (safe to re-run; upserts by slug / SKU).
// Copy, prices, stock and comfort scores are placeholders from the design handoff. Confirm before launch.
// Photo pairings were checked against the TripleN design system's product notes, and copy that
// contradicted the photo (sleeve/leg length) was corrected to match what the photo shows.
import { db } from './client'
import { SIZES, productVariants, products, vouchers, type Size } from './schema'

type Seed = {
  slug: string
  number: string
  name: string
  pattern: 'gingham' | 'dot' | 'stripe' | 'satin' | 'dress'
  swatch: string
  code: string // SKU pattern code
  cut: string // SKU cut code
  cutLine: string
  inside: string
  description: string
  fabric: string
  priceIdr: number
  comfort: [number, number, number]
  isNew?: boolean
  isLimited?: boolean
  sortOrder: number
  images: string[]
  stock: number[] // S, M, L, XL, XXL
}

const P: Seed[] = [
  {
    slug: 'cherry-dot-set', number: '02', name: 'Cherry Dot Set', pattern: 'dot', swatch: 'dot', code: 'CHRD', cut: 'SSLL',
    cutLine: 'Short Sleeve · Long Legs', inside: 'Atasan lengan pendek + celana panjang',
    description: 'Polkadot merah ceri di atas, garis di bawah. Ceria tanpa berlebihan.',
    fabric: '100% katun, 120 gsm. Kerah piping, saku berenda, celana pinggang karet.',
    priceIdr: 319000, comfort: [4, 4, 3], isNew: true, sortOrder: 1, images: ['/products/cherry-dot-set.jpg'], stock: [10, 16, 12, 7, 4],
  },
  {
    slug: 'sky-gingham-set', number: '01', name: 'Sky Gingham Set', pattern: 'gingham', swatch: 'sky', code: 'SKYG', cut: 'SSSL',
    cutLine: 'Short Sleeve · Short Legs', inside: 'Atasan lengan pendek + celana pendek',
    description: 'Kotak-kotak biru langit dengan ric-rac merah muda. Katun ringan yang makin lembut setiap dicuci.',
    fabric: '100% katun gingham, 120 gsm. Ringan, sejuk, tidak licin.',
    priceIdr: 289000, comfort: [5, 3, 2], isNew: true, sortOrder: 2, images: ['/products/sky-gingham-set.jpg'], stock: [8, 14, 10, 0, 3],
  },
  {
    slug: 'rose-paisley-dress', number: '06', name: 'Rose Paisley Dress', pattern: 'dress', swatch: 'paisley', code: 'RPAI', cut: 'DRSS',
    cutLine: 'Sleep Dress', inside: 'Satu dress tidur',
    description: 'Dress longgar bermotif paisley dengan renda krem, sejuk dan tidak menempel di kulit.',
    fabric: '100% katun voile. Renda krem di kerah dan lengan.',
    priceIdr: 299000, comfort: [5, 4, 4], isNew: true, sortOrder: 3, images: ['/products/rose-paisley-dress.jpg'], stock: [7, 11, 9, 5, 2],
  },
  {
    slug: 'plum-satin-set', number: '04', name: 'Plum Satin Set', pattern: 'satin', swatch: 'satin', code: 'PLMS', cut: 'SSSL',
    cutLine: 'Short Sleeve · Short Legs', inside: 'Atasan lengan pendek + celana pendek',
    description: 'Satin plum dengan piping krem. Dingin saat pertama disentuh, lalu jatuh pelan mengikuti tubuh.',
    fabric: 'Satin, piping krem, bordir 3N di saku.',
    priceIdr: 429000, comfort: [3, 5, 5], isLimited: true, sortOrder: 4, images: ['/products/plum-satin-set.jpg'], stock: [4, 6, 5, 3, 2],
  },
  {
    slug: 'sage-gingham-set', number: '03', name: 'Sage Gingham Set', pattern: 'gingham', swatch: 'sage', code: 'SAGG', cut: 'SSLL',
    cutLine: 'Short Sleeve · Long Legs', inside: 'Atasan lengan pendek + celana panjang',
    description: 'Hijau sage yang tenang, dengan celana panjang untuk membaca lama di malam yang sejuk.',
    fabric: '100% katun gingham, 120 gsm. Ringan, sejuk, tidak licin.',
    priceIdr: 349000, comfort: [5, 3, 2], sortOrder: 5, images: ['/products/sage-gingham-set.jpg'], stock: [2, 3, 1, 0, 0],
  },
  {
    slug: 'blue-stripe-set', number: '05', name: 'Blue Stripe Set', pattern: 'stripe', swatch: 'stripe', code: 'BLST', cut: 'LSLL',
    cutLine: 'Long Sleeve · Long Legs', inside: 'Atasan lengan panjang + celana panjang',
    description: 'Garis biru ala kain ticking dengan ric-rac merah. Rapi untuk pagi santai.',
    fabric: '100% katun ticking stripe. Ric-rac merah di kerah, manset dan kaki.',
    priceIdr: 319000, comfort: [4, 3, 3], sortOrder: 6, images: ['/products/blue-stripe-set.jpg'], stock: [9, 12, 10, 6, 3],
  },
  {
    slug: 'sky-gingham-long-set', number: '07', name: 'Sky Gingham Long Set', pattern: 'gingham', swatch: 'sky', code: 'SKYG', cut: 'LSLL',
    cutLine: 'Long Sleeve · Long Legs', inside: 'Atasan lengan panjang + celana panjang',
    description: 'Kotak-kotak biru langit berlengan panjang, untuk malam yang sejuk dan pagi yang pelan.',
    fabric: '100% katun gingham, 120 gsm. Ric-rac merah muda di kerah dan manset.',
    priceIdr: 319000, comfort: [4, 3, 3], sortOrder: 7, images: ['/products/sky-gingham-long.jpg'], stock: [6, 10, 8, 4, 2],
  },
  {
    slug: 'sage-gingham-short-set', number: '08', name: 'Sage Gingham Short Set', pattern: 'gingham', swatch: 'sage', code: 'SAGG', cut: 'SSSL',
    cutLine: 'Short Sleeve · Short Legs', inside: 'Atasan lengan pendek + celana pendek',
    description: 'Hijau sage versi ringan untuk malam yang gerah.',
    fabric: '100% katun gingham, 120 gsm. Ringan, sejuk, tidak licin.',
    priceIdr: 289000, comfort: [5, 4, 3], sortOrder: 8, images: ['/products/sage-gingham-short.jpg'], stock: [8, 12, 9, 5, 3],
  },
]

// ponytail: sample unit cost at ~42% of price, rounded to Rp 500. Replace with real costs from production POs.
const unitCost = (price: number) => Math.round((price * 0.42) / 500) * 500

async function main() {
  for (const s of P) {
    const values = {
      slug: s.slug, number: s.number, name: s.name, pattern: s.pattern, swatch: s.swatch, cutLine: s.cutLine, inside: s.inside,
      description: s.description, fabric: s.fabric, priceIdr: s.priceIdr, isNew: !!s.isNew, isLimited: !!s.isLimited,
      comfortCool: s.comfort[0], comfortSoft: s.comfort[1], comfortDrape: s.comfort[2], images: s.images, sortOrder: s.sortOrder,
    }
    const [p] = await db.insert(products).values(values).onConflictDoUpdate({ target: products.slug, set: values }).returning({ id: products.id })
    for (const [i, size] of SIZES.entries()) {
      const v = { productId: p.id, size: size as Size, sku: `TN-${s.code}-${s.cut}-${size}`, stock: s.stock[i], unitCostIdr: unitCost(s.priceIdr) }
      await db.insert(productVariants).values(v).onConflictDoUpdate({ target: productVariants.sku, set: { stock: v.stock, unitCostIdr: v.unitCostIdr } })
    }
  }
  await db.insert(vouchers).values({ code: 'TIDURPULAS', percentOff: 10, minSubtotalIdr: 300000 }).onConflictDoNothing()
  console.log(`Seeded ${P.length} products, ${P.length * SIZES.length} variants, 1 voucher.`)
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
