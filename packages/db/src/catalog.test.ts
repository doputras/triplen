import assert from 'node:assert/strict'
import { randomInt } from 'node:crypto'
import { after, before, test } from 'node:test'
import { eq } from 'drizzle-orm'
import { CartError, addItem, createCart, getCart } from './cart'
import { getCollectionBySlug, getProductBySlug, listLiveCollections, listProducts } from './catalog'
import { db } from './client'
import { carts, collections, materials, productMaterials, productVariants, products } from './schema'

// Runs against the local dev database: everything created here is removed in after().

const run = `${Date.now().toString(36)}${randomInt(1e6).toString(36)}`
const slug = `test-catalog-${run}`
let collectionId = ''
let emptyId = ''
let productId = ''
let materialId = ''

before(async () => {
  const base = { number: '99', eyebrow: 'Uji', headline: 'Uji', image: '/mood/x.jpg' }
  ;[{ id: collectionId }] = await db.insert(collections).values({ ...base, slug, name: 'Uji katalog', status: 'draft' }).returning({ id: collections.id })
  ;[{ id: emptyId }] = await db.insert(collections).values({ ...base, slug: `${slug}-empty`, name: 'Uji kosong', status: 'live' }).returning({ id: collections.id })
  ;[{ id: productId }] = await db
    .insert(products)
    .values({
      slug,
      collectionId,
      number: '99',
      name: 'Test Catalog Set',
      pattern: 'gingham',
      swatch: 'sky',
      cutLine: 'Short Sleeve · Short Legs',
      inside: 'Uji',
      description: 'Uji',
      fabric: 'Uji',
      priceIdr: 100000,
      comfortCool: 3,
      comfortSoft: 3,
      comfortDrape: 3,
      images: ['/products/sky-gingham-set.jpg'],
    })
    .returning({ id: products.id })
  await db.insert(productVariants).values({ productId, size: 'M', sku: `TN-TEST-SSSL-${run}-M`, stock: 3 })
  ;[{ id: materialId }] = await db.insert(materials).values({ name: `Kain uji ${run}`, kind: 'fabric', unit: 'm', swatch: '#123456' }).returning({ id: materials.id })
})

after(async () => {
  await db.delete(products).where(eq(products.id, productId)) // variants and recipe rows cascade
  await db.delete(materials).where(eq(materials.id, materialId))
  await db.delete(collections).where(eq(collections.id, collectionId))
  await db.delete(collections).where(eq(collections.id, emptyId))
  await db.$client.end()
})

const live = (status: 'draft' | 'live') => db.update(collections).set({ status }).where(eq(collections.id, collectionId))

test('a set in a draft collection is off the store until the collection goes live', async () => {
  await live('draft')
  assert.ok(!(await listProducts()).some((p) => p.slug === slug))
  assert.equal(await getProductBySlug(slug), null)
  assert.equal(await getCollectionBySlug(slug), null)
  assert.ok(!(await listLiveCollections()).some((c) => c.id === collectionId))

  await live('live')
  assert.ok((await listProducts()).some((p) => p.slug === slug))
  assert.equal((await getProductBySlug(slug))?.slug, slug)
  assert.deepEqual(
    (await getCollectionBySlug(slug))?.products.map((p) => p.slug),
    [slug],
  )
  assert.ok((await listLiveCollections()).some((c) => c.id === collectionId))
})

test('a set whose collection goes back to draft leaves existing bags and cannot be added', async () => {
  await live('live')
  const cartId = await createCart()
  try {
    const [v] = await db.select({ id: productVariants.id }).from(productVariants).where(eq(productVariants.productId, productId))
    await addItem(cartId, v.id)
    assert.equal((await getCart(cartId))?.lines.length, 1)
    await live('draft')
    assert.equal((await getCart(cartId))?.lines.length, 0)
    await assert.rejects(addItem(cartId, v.id), (e) => e instanceof CartError && e.code === 'not_found')
  } finally {
    await db.delete(carts).where(eq(carts.id, cartId))
    await live('draft')
  }
})

test('a live collection with no sets is not listed', async () => {
  assert.ok(!(await listLiveCollections()).some((c) => c.id === emptyId))
  assert.equal(await getCollectionBySlug(`${slug}-empty`), null)
})

test('a set shows its main fabric swatch once its recipe has one', async () => {
  await live('live')
  assert.equal((await getProductBySlug(slug))?.swatch, 'sky')
  await db.insert(productMaterials).values({ productId, materialId, size: 'M', quantity: 2.2, isMain: true })
  assert.equal((await getProductBySlug(slug))?.swatch, '#123456')
  assert.equal((await listProducts({ collectionId })).find((p) => p.slug === slug)?.swatch, '#123456')
})
