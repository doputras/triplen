// Sample catalog for development: `pnpm db:seed` (safe to re-run; upserts by slug / SKU).
// Copy, prices, stock and comfort scores are placeholders from the design handoff. Confirm before launch.
// Photo pairings were checked against the TripleN design system's product notes, and copy that
// contradicted the photo (sleeve/leg length) was corrected to match what the photo shows.
import { eq } from 'drizzle-orm'
import { db } from './client'
import {
  SIZES,
  collections,
  materialMovements,
  materials,
  partners,
  productMaterials,
  productVariants,
  productionOrders,
  products,
  vouchers,
  type Size,
} from './schema'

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
  edition: string // collection slug
  weight?: number // grams, default 300
}

const P: Seed[] = [
  {
    slug: 'cherry-dot-set', number: '02', name: 'Cherry Dot Set', pattern: 'dot', swatch: 'dot', code: 'CHRD', cut: 'SSLL',
    cutLine: 'Short Sleeve · Long Legs', inside: 'Atasan lengan pendek + celana panjang',
    description: 'Polkadot merah ceri di atas, garis di bawah. Ceria tanpa berlebihan.',
    fabric: '100% katun, 120 gsm. Kerah piping, saku berenda, celana pinggang karet.',
    priceIdr: 319000, comfort: [4, 4, 3], isNew: true, sortOrder: 1, images: ['/products/cherry-dot-set.jpg'], stock: [10, 16, 12, 7, 4], edition: 'garis-polkadot',
  },
  {
    slug: 'sky-gingham-set', number: '01', name: 'Sky Gingham Set', pattern: 'gingham', swatch: 'sky', code: 'SKYG', cut: 'SSSL',
    cutLine: 'Short Sleeve · Short Legs', inside: 'Atasan lengan pendek + celana pendek',
    description: 'Kotak-kotak biru langit dengan ric-rac merah muda. Katun ringan yang makin lembut setiap dicuci.',
    fabric: '100% katun gingham, 120 gsm. Ringan, sejuk, tidak licin.',
    priceIdr: 289000, comfort: [5, 3, 2], isNew: true, sortOrder: 2, images: ['/products/sky-gingham-set.jpg'], stock: [8, 14, 10, 0, 3], edition: 'gingham-klasik',
  },
  {
    slug: 'rose-paisley-dress', number: '06', name: 'Rose Paisley Dress', pattern: 'dress', swatch: 'paisley', code: 'RPAI', cut: 'DRSS',
    cutLine: 'Sleep Dress', inside: 'Satu dress tidur',
    description: 'Dress longgar bermotif paisley dengan renda krem, sejuk dan tidak menempel di kulit.',
    fabric: '100% katun voile. Renda krem di kerah dan lengan.',
    priceIdr: 299000, comfort: [5, 4, 4], isNew: true, sortOrder: 3, images: ['/products/rose-paisley-dress.jpg'], stock: [7, 11, 9, 5, 2], edition: 'musim-hujan', weight: 250,
  },
  {
    slug: 'plum-satin-set', number: '04', name: 'Plum Satin Set', pattern: 'satin', swatch: 'satin', code: 'PLMS', cut: 'SSSL',
    cutLine: 'Short Sleeve · Short Legs', inside: 'Atasan lengan pendek + celana pendek',
    description: 'Satin plum dengan piping krem. Dingin saat pertama disentuh, lalu jatuh pelan mengikuti tubuh.',
    fabric: 'Satin, piping krem, bordir 3N di saku.',
    priceIdr: 429000, comfort: [3, 5, 5], isLimited: true, sortOrder: 4, images: ['/products/plum-satin-set.jpg'], stock: [4, 6, 5, 3, 2], edition: 'musim-hujan',
  },
  {
    slug: 'sage-gingham-set', number: '03', name: 'Sage Gingham Set', pattern: 'gingham', swatch: 'sage', code: 'SAGG', cut: 'SSLL',
    cutLine: 'Short Sleeve · Long Legs', inside: 'Atasan lengan pendek + celana panjang',
    description: 'Hijau sage yang tenang, dengan celana panjang untuk membaca lama di malam yang sejuk.',
    fabric: '100% katun gingham, 120 gsm. Ringan, sejuk, tidak licin.',
    priceIdr: 349000, comfort: [5, 3, 2], sortOrder: 5, images: ['/products/sage-gingham-set.jpg'], stock: [2, 3, 1, 0, 0], edition: 'gingham-klasik',
  },
  {
    slug: 'blue-stripe-set', number: '05', name: 'Blue Stripe Set', pattern: 'stripe', swatch: 'stripe', code: 'BLST', cut: 'LSLL',
    cutLine: 'Long Sleeve · Long Legs', inside: 'Atasan lengan panjang + celana panjang',
    description: 'Garis biru ala kain ticking dengan ric-rac merah. Rapi untuk pagi santai.',
    fabric: '100% katun ticking stripe. Ric-rac merah di kerah, manset dan kaki.',
    priceIdr: 319000, comfort: [4, 3, 3], sortOrder: 6, images: ['/products/blue-stripe-set.jpg'], stock: [9, 12, 10, 6, 3], edition: 'garis-polkadot', weight: 350,
  },
  {
    slug: 'sky-gingham-long-set', number: '07', name: 'Sky Gingham Long Set', pattern: 'gingham', swatch: 'sky', code: 'SKYG', cut: 'LSLL',
    cutLine: 'Long Sleeve · Long Legs', inside: 'Atasan lengan panjang + celana panjang',
    description: 'Kotak-kotak biru langit berlengan panjang, untuk malam yang sejuk dan pagi yang pelan.',
    fabric: '100% katun gingham, 120 gsm. Ric-rac merah muda di kerah dan manset.',
    priceIdr: 319000, comfort: [4, 3, 3], sortOrder: 7, images: ['/products/sky-gingham-long.jpg'], stock: [6, 10, 8, 4, 2], edition: 'musim-hujan', weight: 350,
  },
  {
    slug: 'sage-gingham-short-set', number: '08', name: 'Sage Gingham Short Set', pattern: 'gingham', swatch: 'sage', code: 'SAGG', cut: 'SSSL',
    cutLine: 'Short Sleeve · Short Legs', inside: 'Atasan lengan pendek + celana pendek',
    description: 'Hijau sage versi ringan untuk malam yang gerah.',
    fabric: '100% katun gingham, 120 gsm. Ringan, sejuk, tidak licin.',
    priceIdr: 289000, comfort: [5, 4, 3], sortOrder: 8, images: ['/products/sage-gingham-short.jpg'], stock: [8, 12, 9, 5, 3], edition: 'gingham-klasik',
  },
]

// Sample editions: copy and mood photos are placeholders. sortOrder 0 is the newest (top of the store).
const C = [
  {
    slug: 'musim-hujan', number: '03', name: 'Edisi musim hujan', eyebrow: 'Untuk malam hujan', headline: 'Satin plum yang jatuh', headlineAccent: 'pelan.',
    blurb: 'Satin, voile, dan gingham berlengan panjang untuk malam yang basah dan pagi yang lambat.', image: '/mood/cottonbro-3738094.jpg', sortOrder: 0,
  },
  {
    slug: 'garis-polkadot', number: '02', name: 'Garis & polkadot', eyebrow: 'Untuk pagi santai', headline: 'Garis yang rapi, titik yang', headlineAccent: 'ceria.',
    blurb: 'Ticking stripe biru dan polkadot merah ceri. Rapi untuk sarapan, tetap nyaman sampai siang.', image: '/mood/mart-production-7606033.jpg', sortOrder: 1,
  },
  {
    slug: 'gingham-klasik', number: '01', name: 'Gingham klasik', eyebrow: 'Yang selalu ada', headline: 'Kotak-kotak yang makin', headlineAccent: 'lembut.',
    blurb: 'Katun gingham 120 gsm yang makin lembut setiap dicuci. Biru langit atau sage, pendek atau panjang.', image: '/mood/cottonbro-4056509.jpg', sortOrder: 2,
  },
]

const SUPPLIER = 'CV Tekstil Sejahtera'
const TRIMS = 'Toko Kancing Pasar Baru'
const TAILOR = 'Bu Euis'
const PARTNERS = [
  { kind: 'supplier' as const, name: SUPPLIER, area: 'Cigondewah' },
  { kind: 'supplier' as const, name: TRIMS, area: 'Pasar Baru' },
  { kind: 'tailor' as const, name: TAILOR, area: 'Cigondewah' },
]

// From the inventory design's sample panel. Seeded once (never overwritten), with an opening movement each.
const M = [
  { name: 'Katun gingham sky', kind: 'fabric' as const, unit: 'm' as const, swatch: 'sky', onHand: 42, unitCostIdr: 28000, reorderBelow: 20, supplier: SUPPLIER },
  { name: 'Katun gingham sage', kind: 'fabric' as const, unit: 'm' as const, swatch: 'sage', onHand: 18, unitCostIdr: 28000, reorderBelow: 20, supplier: SUPPLIER },
  { name: 'Satin plum', kind: 'fabric' as const, unit: 'm' as const, swatch: 'satin', onHand: 65, unitCostIdr: 45000, reorderBelow: 20, supplier: SUPPLIER },
  { name: 'Ric-rac merah muda', kind: 'trim' as const, unit: 'm' as const, swatch: '#e0559a', onHand: 120, unitCostIdr: 1500, reorderBelow: 40, supplier: TRIMS },
  { name: 'Kancing batok', kind: 'accessory' as const, unit: 'pcs' as const, swatch: '#8c6a4f', onHand: 600, unitCostIdr: 500, reorderBelow: 200, supplier: TRIMS },
]

// Recipes: quantity per piece for S, M, L, XL, XXL. The first row of each set is its main fabric.
const R: Record<string, [material: string, perSize: number[]][]> = {
  'sky-gingham-set': [
    ['Katun gingham sky', [2.0, 2.2, 2.4, 2.6, 2.8]],
    ['Ric-rac merah muda', [2.5, 2.6, 2.7, 2.8, 2.9]],
    ['Kancing batok', [6, 6, 6, 6, 6]],
  ],
  'sage-gingham-set': [
    ['Katun gingham sage', [2.4, 2.6, 2.8, 3.0, 3.2]],
    ['Kancing batok', [6, 6, 6, 6, 6]],
  ],
  'plum-satin-set': [
    ['Satin plum', [2.1, 2.3, 2.5, 2.7, 2.9]],
    ['Kancing batok', [6, 6, 6, 6, 6]],
  ],
}

const PO = [
  { number: 'PO-2610-03', product: 'sky-gingham-set', quantities: { S: 10, M: 25, L: 25, XL: 15, XXL: 5 }, stage: 'sewing' as const, feePerPieceIdr: 35000, dueDate: '2026-10-27' },
  {
    number: 'PO-2610-02', product: 'sage-gingham-set', quantities: { S: 10, M: 20, L: 15, XL: 10, XXL: 5 }, stage: 'fabric' as const, feePerPieceIdr: 35000, dueDate: '2026-11-05',
    note: 'Kain 160 m dari CV Tekstil Sejahtera, tiba 22 Okt.',
  },
]

// ponytail: sample unit cost at ~42% of price, rounded to Rp 500. Replace with real costs from production POs.
const unitCost = (price: number) => Math.round((price * 0.42) / 500) * 500

async function main() {
  const editionId = new Map<string, string>()
  for (const c of C) {
    const values = { ...c, status: 'live' as const }
    const [row] = await db.insert(collections).values(values).onConflictDoUpdate({ target: collections.slug, set: values }).returning({ id: collections.id })
    editionId.set(c.slug, row.id)
  }

  const productId = new Map<string, string>()
  for (const s of P) {
    const values = {
      slug: s.slug, number: s.number, name: s.name, pattern: s.pattern, swatch: s.swatch, cutLine: s.cutLine, inside: s.inside,
      description: s.description, fabric: s.fabric, priceIdr: s.priceIdr, isNew: !!s.isNew, isLimited: !!s.isLimited,
      comfortCool: s.comfort[0], comfortSoft: s.comfort[1], comfortDrape: s.comfort[2], images: s.images, sortOrder: s.sortOrder,
      collectionId: editionId.get(s.edition)!, weightGrams: s.weight ?? 300,
    }
    const [p] = await db.insert(products).values(values).onConflictDoUpdate({ target: products.slug, set: values }).returning({ id: products.id })
    productId.set(s.slug, p.id)
    for (const [i, size] of SIZES.entries()) {
      const v = { productId: p.id, size: size as Size, sku: `TN-${s.code}-${s.cut}-${size}`, stock: s.stock[i], unitCostIdr: unitCost(s.priceIdr) }
      await db.insert(productVariants).values(v).onConflictDoUpdate({ target: productVariants.sku, set: { stock: v.stock, unitCostIdr: v.unitCostIdr } })
    }
  }

  const partnerId = new Map<string, string>()
  for (const p of PARTNERS) {
    const [row] = await db
      .insert(partners)
      .values(p)
      .onConflictDoUpdate({ target: [partners.kind, partners.name], set: { area: p.area } })
      .returning({ id: partners.id })
    partnerId.set(p.name, row.id)
  }

  const materialId = new Map<string, string>()
  for (const { supplier, ...m } of M) {
    const [created] = await db
      .insert(materials)
      .values({ ...m, supplierId: partnerId.get(supplier)! })
      .onConflictDoNothing({ target: materials.name })
      .returning({ id: materials.id })
    if (created) {
      await db.insert(materialMovements).values({ materialId: created.id, delta: m.onHand, reason: 'adjustment', unitCostIdr: m.unitCostIdr, note: 'Saldo awal (data contoh)' })
    }
    materialId.set(m.name, created?.id ?? (await db.query.materials.findFirst({ where: eq(materials.name, m.name), columns: { id: true } }))!.id)
  }

  for (const [slug, rows] of Object.entries(R)) {
    for (const [i, [material, perSize]] of rows.entries()) {
      for (const [j, size] of SIZES.entries()) {
        const row = { productId: productId.get(slug)!, materialId: materialId.get(material)!, size: size as Size, quantity: perSize[j], isMain: i === 0 }
        await db
          .insert(productMaterials)
          .values(row)
          .onConflictDoUpdate({ target: [productMaterials.productId, productMaterials.materialId, productMaterials.size], set: { quantity: row.quantity, isMain: row.isMain } })
      }
    }
  }

  for (const { product, ...po } of PO) {
    await db
      .insert(productionOrders)
      .values({ ...po, productId: productId.get(product)!, tailorId: partnerId.get(TAILOR)! })
      .onConflictDoNothing({ target: productionOrders.number })
  }

  await db.insert(vouchers).values({ code: 'TIDURPULAS', percentOff: 10, minSubtotalIdr: 300000 }).onConflictDoNothing()
  console.log(
    `Seeded ${C.length} editions, ${P.length} products, ${P.length * SIZES.length} variants, ${PARTNERS.length} partners, ${M.length} materials, ${Object.keys(R).length} recipes, ${PO.length} production orders, 1 voucher.`,
  )
  process.exit(0)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
