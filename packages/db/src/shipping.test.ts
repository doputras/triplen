import assert from 'node:assert/strict'
import { randomInt } from 'node:crypto'
import { after, test } from 'node:test'
import { like } from 'drizzle-orm'
import { db } from './client'
import { shippingCache } from './schema'
import { etaLabel, matchDestination, parcelKg, parseCosts, parseDestinations, shippingOptions, type Destination } from './shipping'
import { mockFetch, quoteShipping, rajaOngkir, searchDestinations, type RajaOngkir } from './shipping-rates'

// Rates run against the dev database (the cache) and the built-in mock: no network.

const run = `${Date.now().toString(36)}${randomInt(1e6).toString(36)}`
const origin = `test-${run}`

/** The mock, counting how many requests reach "RajaOngkir". */
function counting(fail?: 'throw' | 429): RajaOngkir & { calls: () => number } {
  let n = 0
  return {
    source: 'live',
    apiKey: 'test',
    originId: origin,
    calls: () => n,
    fetch: async (input, init) => {
      n++
      if (fail === 'throw') throw new TypeError('fetch failed')
      if (fail === 429) return new Response('quota', { status: 429 })
      return mockFetch(input, init)
    },
  }
}

after(async () => {
  await db.delete(shippingCache).where(like(shippingCache.key, `%${origin}%`))
  await db.delete(shippingCache).where(like(shippingCache.key, `live:search:test-${run}%`))
  await db.$client.end()
})

test('parcelKg: sets plus 100 g packaging, rounded up to whole kg', () => {
  assert.equal(parcelKg([{ weightGrams: 300, quantity: 3 }]), 1)
  assert.equal(parcelKg([{ weightGrams: 300, quantity: 4 }]), 2)
  assert.equal(parcelKg([]), 1)
  assert.equal(parcelKg([{ weightGrams: 250, quantity: 1 }, { weightGrams: 350, quantity: 2 }]), 2)
})

test('etaLabel: RajaOngkir etd as the checkout line', () => {
  assert.equal(etaLabel('2-3 day'), 'Estimasi tiba 2–3 hari')
  assert.equal(etaLabel('1 days'), 'Estimasi tiba 1 hari')
  assert.equal(etaLabel('2'), 'Estimasi tiba 2 hari')
  assert.equal(etaLabel(''), '')
})

test('parseCosts: curated couriers only, priced, cheapest first', () => {
  const options = parseCosts({
    data: [
      { code: 'jne', service: 'YES', cost: 32000, etd: '1 day' },
      { code: 'tiki', service: 'REG', cost: 9000, etd: '2 day' },
      { code: 'jnt', service: 'EZ', cost: 17000, etd: '2-4 day' },
      { code: 'sicepat', service: 'REG', cost: 0, etd: '' },
      { code: 'JNE', service: 'REG', cost: 18000, etd: '2-3 day' },
    ],
  })
  assert.deepEqual(
    options.map((o) => [o.name, o.feeIdr]),
    [
      ['J&T EZ', 17000],
      ['JNE REG', 18000],
      ['JNE YES', 32000],
    ],
  )
  assert.deepEqual(parseCosts({ meta: { code: 400 }, data: null }), [])
})

test('parseDestinations: both field namings, kecamatan as district', () => {
  const [a, b] = parseDestinations({
    data: [
      { id: 17473, label: 'CIATEUL, REGOL, BANDUNG, JAWA BARAT, 40252', subdistrict_name: 'CIATEUL', district_name: 'REGOL', city_name: 'BANDUNG', province_name: 'JAWA BARAT', zip_code: '40252' },
      { id: '9', subdistrict: 'GUBENG', district: 'GUBENG', city: 'SURABAYA', province: 'JAWA TIMUR', zip_code: '60281' },
    ],
  })
  assert.deepEqual(a, { id: '17473', label: 'CIATEUL, REGOL, BANDUNG, JAWA BARAT, 40252', district: 'Regol', city: 'Bandung', province: 'Jawa Barat', postalCode: '40252' })
  assert.equal(b.label, 'GUBENG, GUBENG, SURABAYA, JAWA TIMUR, 60281')
  assert.equal(b.city, 'Surabaya')
})

test('matchDestination: the submitted id must belong to the typed postal code and kecamatan', () => {
  const at = (id: string, district: string, postalCode: string): Destination => ({ id, label: id, district, city: 'Bandung', province: 'Jawa Barat', postalCode })
  const found = [at('a', 'Regol', '40252'), at('b', 'Regol', '40252'), at('c', 'Lengkong', '40262'), at('d', 'Regol', '40253')]
  const regol = { postalCode: '40252', district: 'Regol' }
  assert.equal(matchDestination(found, regol, 'b'), 'b', 'an id among the matches is kept')
  assert.equal(matchDestination(found, regol, 'c'), 'a', "another kecamatan's id is replaced by the match")
  assert.equal(matchDestination(found, regol, 'd'), 'a', "another postal code's id is replaced by the match")
  assert.equal(matchDestination(found, regol, 'not-a-destination'), 'a')
  assert.equal(matchDestination(found, regol), 'a', 'no id submitted: the first match')
  assert.equal(matchDestination(found, { postalCode: '40252', district: 'Cicendo' }, 'a'), null, 'no match, even with an id that exists')
  assert.equal(matchDestination([], regol, 'a'), null)
  assert.equal(matchDestination([at('x', 'REGOL', '40252')], { postalCode: '40252', district: 'Kec.  regol ' }), 'x', 'Kec., case and spacing are ignored')
  assert.equal(matchDestination(null, regol, 'whatever'), 'whatever', 'search unavailable: the submitted id is kept')
  assert.equal(matchDestination(null, regol), undefined)
})

test('quoteShipping: live rates with GoSend first around Bandung, cached for 24 hours', async () => {
  const ro = counting()
  const now = new Date()
  const first = await quoteShipping({ destinationId: `m-40252-${run}`, city: 'Bandung', kg: 1 }, ro, now)
  assert.equal(first.live, true)
  assert.equal(first.options[0].courier, 'gosend')
  assert.ok(first.options.every((o) => o.courier !== 'tiki'))
  const fees = first.options.slice(1).map((o) => o.feeIdr)
  assert.deepEqual(fees, [...fees].sort((a, b) => a - b))
  assert.equal(ro.calls(), 1)

  await quoteShipping({ destinationId: `m-40252-${run}`, city: 'Bandung', kg: 1 }, ro, new Date(now.getTime() + 23 * 3_600_000))
  assert.equal(ro.calls(), 1, 'within 24h the cache answers')
  await quoteShipping({ destinationId: `m-40252-${run}`, city: 'Bandung', kg: 2 }, ro, now)
  assert.equal(ro.calls(), 2, 'another weight is another rate')
  await quoteShipping({ destinationId: `m-40252-${run}`, city: 'Bandung', kg: 1 }, ro, new Date(now.getTime() + 25 * 3_600_000))
  assert.equal(ro.calls(), 3, 'after 24h it asks again')
})

test('quoteShipping: an error, a quota refusal or no client falls back to the flat rates', async () => {
  for (const ro of [counting('throw'), counting(429)]) {
    const quote = await quoteShipping({ destinationId: `m-60281-${run}`, city: 'Kota Bandung', kg: 1 }, ro)
    assert.equal(quote.live, false)
    assert.deepEqual(quote.options, shippingOptions('Kota Bandung'))
  }
  assert.deepEqual(await quoteShipping({ destinationId: 'x', city: 'Surabaya', kg: 1 }, null), { options: shippingOptions('Surabaya'), live: false })
  // Failures are not cached: the next call asks again.
  const ro = counting()
  assert.equal((await quoteShipping({ destinationId: `m-60281-${run}`, city: 'Surabaya', kg: 1 }, ro)).live, true)
})

test('quoteShipping: an HTTP 200 with an error meta is a failure and is never cached', async () => {
  let n = 0
  const ro: RajaOngkir = { ...counting(), originId: `${origin}-err`, fetch: async () => (n++, Response.json({ meta: { message: 'Quota exceeded', code: 429, status: 'error' }, data: [] })) }
  for (const city of ['Kota Bandung', 'Surabaya']) {
    const quote = await quoteShipping({ destinationId: `m-60281-${run}`, city, kg: 1 }, ro)
    assert.equal(quote.live, false)
  }
  assert.equal(n, 2, 'the second call asked again: nothing was cached')
  assert.equal(await searchDestinations(`err-${run}`, ro), null)
})

test('rajaOngkir: mock in development, flat rates in production without a key', () => {
  assert.equal(rajaOngkir({ NODE_ENV: 'development' })?.source, 'mock')
  assert.equal(rajaOngkir({ NODE_ENV: 'production' }), null)
  assert.equal(rajaOngkir({ NODE_ENV: 'production', RAJAONGKIR_API_KEY: 'k', RAJAONGKIR_ORIGIN_ID: '1' })?.source, 'live')
})

test('searchDestinations: postal code or kecamatan, at least 3 characters; null when unavailable', async () => {
  assert.equal(await searchDestinations('40252', null), null)
  assert.equal(await searchDestinations('40252', counting('throw')), null)
  const ro = { ...counting(), source: 'live' as const }
  assert.deepEqual(await searchDestinations('40', ro), [])
  // The cache is keyed by query: a run-unique query keeps this from reading an older run's answer.
  assert.deepEqual(await searchDestinations(`test-${run}`, ro), [])
  assert.equal(ro.calls(), 1)
  const found = await searchDestinations('40252', rajaOngkir({ NODE_ENV: 'development' }))
  assert.equal(found?.[0]?.district, 'Regol')
  assert.equal(found?.[0]?.postalCode, '40252')
})
