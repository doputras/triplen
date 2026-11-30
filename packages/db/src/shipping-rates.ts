import { eq } from 'drizzle-orm'
import { db } from './client'
import { shippingCache } from './schema'
import { COURIERS, parseCosts, parseDestinations, shippingOptions, withGoSend, type Destination, type ShippingOption } from './shipping'

// Live shipping rates from RajaOngkir (run by Komerce), cached in shipping_cache: the Starter plan allows 100 rate
// checks a day. Without RAJAONGKIR_API_KEY, development answers from a mock in RajaOngkir's own response format and
// production charges the flat rates. Any failure (HTTP error, timeout, quota) also falls back to the flat rates,
// so checkout never blocks on a courier API.

const BASE = 'https://rajaongkir.komerce.id/api/v1'
const TIMEOUT_MS = 5000
const RATE_TTL_MS = 24 * 3_600_000
const SEARCH_TTL_MS = 7 * 24 * 3_600_000

export type RajaOngkir = { source: 'live' | 'mock'; apiKey: string; originId: string; fetch: typeof fetch }

let warnedNoKey = false // once per server process

/** The configured client: the real API with a key, the mock in development, null (flat rates) otherwise. */
export function rajaOngkir(env: NodeJS.ProcessEnv = process.env): RajaOngkir | null {
  const apiKey = env.RAJAONGKIR_API_KEY
  if (apiKey) {
    if (env.RAJAONGKIR_ORIGIN_ID) return { source: 'live', apiKey, originId: env.RAJAONGKIR_ORIGIN_ID, fetch }
    console.error('RAJAONGKIR_ORIGIN_ID is not set: using flat shipping rates.')
    return null
  }
  if (env.NODE_ENV === 'production') {
    if (!warnedNoKey) console.error('RAJAONGKIR_API_KEY is not set: using flat shipping rates.')
    warnedNoKey = true
    return null
  }
  return { source: 'mock', apiKey: 'mock', originId: MOCK_ORIGIN, fetch: mockFetch }
}

// ponytail: the docs show the key in a `key` header (one catalog says `x-api-key`); confirm on the first live call.
const auth = (apiKey: string) => ({ key: apiKey })

async function call(ro: RajaOngkir, path: string, init: RequestInit = {}): Promise<unknown> {
  const res = await ro.fetch(`${BASE}/${path}`, { ...init, headers: { ...init.headers, ...auth(ro.apiKey) }, signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!res.ok) throw new Error(`RajaOngkir ${path.split('?')[0]}: HTTP ${res.status}`)
  const body = (await res.json()) as { meta?: { status?: string; message?: string } }
  // An HTTP 200 can still carry an error (quota, bad key): never let it be parsed and cached as an empty answer.
  if (body?.meta?.status !== 'success') throw new Error(`RajaOngkir ${path.split('?')[0]}: ${body?.meta?.message ?? 'no success status'}`)
  return body
}

/** A cached answer younger than ttl, else a fresh one (stored). Failures are never cached. */
async function cached<T>(key: string, ttlMs: number, now: Date, load: () => Promise<T>): Promise<T> {
  const [row] = await db.select().from(shippingCache).where(eq(shippingCache.key, key))
  if (row && now.getTime() - row.fetchedAt.getTime() < ttlMs) return row.data as T
  const data = await load()
  await db
    .insert(shippingCache)
    .values({ key, data, fetchedAt: now })
    .onConflictDoUpdate({ target: shippingCache.key, set: { data, fetchedAt: now } })
  return data
}

class NoRates extends Error {}

export type Quote = { options: ShippingOption[]; live: boolean }

/** Courier options for a destination and parcel weight: GoSend first around Bandung, then live rates cheapest first. */
export async function quoteShipping(
  { destinationId, city, kg }: { destinationId?: string | null; city: string; kg: number },
  ro: RajaOngkir | null = rajaOngkir(),
  now = new Date(),
): Promise<Quote> {
  const flat = { options: shippingOptions(city), live: false }
  if (!ro || !destinationId) return flat
  try {
    const options = await cached(`${ro.source}:rate:${ro.originId}:${destinationId}:${kg}`, RATE_TTL_MS, now, async () => {
      const found = parseCosts(
        await call(ro, 'calculate/domestic-cost', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ origin: ro.originId, destination: destinationId, weight: String(kg * 1000), courier: Object.keys(COURIERS).join(':') }),
        }),
      )
      // Never cache an empty list: a route none of our couriers serve charges the flat rates (below) and is asked again.
      if (!found.length) throw new NoRates()
      return found
    })
    return { options: withGoSend(options, city), live: true }
  } catch (e) {
    if (!(e instanceof NoRates)) console.error('RajaOngkir rates unavailable, using flat rates.', e)
    return flat
  }
}

/**
 * Kecamatan / postal code search for the address field: [] when nothing matches, null when the search itself is
 * unavailable (no RajaOngkir, an error). Callers fall back to the plain address fields and flat rates on null.
 */
export async function searchDestinations(query: string, ro: RajaOngkir | null = rajaOngkir(), now = new Date()): Promise<Destination[] | null> {
  const q = query.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 60)
  if (!ro) return null
  if (q.length < 3) return []
  try {
    return await cached(`${ro.source}:search:${q}`, SEARCH_TTL_MS, now, async () =>
      parseDestinations(await call(ro, `destination/domestic-destination?${new URLSearchParams({ search: q, limit: '10', offset: '0' })}`)),
    )
  } catch (e) {
    console.error('RajaOngkir search unavailable.', e)
    return null
  }
}

// ---- Development mock: answers in RajaOngkir's own format, so the parsing and caching above run for real ----------

const MOCK_ORIGIN = 'mock-40252'

const MOCK_DESTINATIONS = [
  ['m-40252', 'CIATEUL', 'REGOL', 'BANDUNG', 'JAWA BARAT', '40252'],
  ['m-40262', 'MALABAR', 'LENGKONG', 'BANDUNG', 'JAWA BARAT', '40262'],
  ['m-40135', 'DAGO', 'COBLONG', 'BANDUNG', 'JAWA BARAT', '40135'],
  ['m-40191', 'CIGADUNG', 'CIBEUNYING KALER', 'BANDUNG', 'JAWA BARAT', '40191'],
  ['m-40525', 'CIMAHI', 'CIMAHI TENGAH', 'CIMAHI', 'JAWA BARAT', '40525'],
  ['m-12730', 'KUNINGAN BARAT', 'MAMPANG PRAPATAN', 'JAKARTA SELATAN', 'DKI JAKARTA', '12730'],
  ['m-60281', 'AIRLANGGA', 'GUBENG', 'SURABAYA', 'JAWA TIMUR', '60281'],
  ['m-36122', 'TELANAIPURA', 'TELANAIPURA', 'JAMBI', 'JAMBI', '36122'],
  ['m-80119', 'DAUH PURI', 'DENPASAR BARAT', 'DENPASAR', 'BALI', '80119'],
].map(([id, subdistrict_name, district_name, city_name, province_name, zip_code]) => ({
  id,
  label: `${subdistrict_name}, ${district_name}, ${city_name}, ${province_name}, ${zip_code}`,
  subdistrict_name,
  district_name,
  city_name,
  province_name,
  zip_code,
}))

// Per-kg prices. tiki is here on purpose: not in COURIERS, so it must never reach the customer.
const MOCK_SERVICES: [code: string, service: string, perKg: number, etd: string][] = [
  ['jne', 'REG', 18000, '2-3 day'],
  ['jne', 'YES', 32000, '1 day'],
  ['jnt', 'EZ', 17000, '2-4 day'],
  ['sicepat', 'REG', 16000, '2-3 day'],
  ['sicepat', 'BEST', 22000, '1-2 day'],
  ['anteraja', 'REG', 16500, '2-4 day'],
  ['pos', 'Pos Reguler', 15000, '3-5 day'],
  ['ide', 'STD', 14000, '3-4 day'],
  ['tiki', 'REG', 19000, '2-3 day'],
]

const ok = (data: unknown) => Response.json({ meta: { message: 'Success (mock)', code: 200, status: 'success' }, data })

/** A stand-in for fetch that serves the two RajaOngkir endpoints we use. Bandung-area destinations ship cheaper. */
export const mockFetch: typeof fetch = async (input, init) => {
  const url = new URL(String(input))
  if (url.pathname.endsWith('/destination/domestic-destination')) {
    const q = (url.searchParams.get('search') ?? '').toLowerCase()
    return ok(MOCK_DESTINATIONS.filter((d) => d.label.toLowerCase().includes(q)).slice(0, Number(url.searchParams.get('limit') ?? 10)))
  }
  if (url.pathname.endsWith('/calculate/domestic-cost')) {
    const body = new URLSearchParams(String(init?.body ?? ''))
    const kg = Math.max(1, Math.ceil(Number(body.get('weight')) / 1000))
    const near = /^m-40[0-5]/.test(body.get('destination') ?? '')
    const wanted = new Set((body.get('courier') ?? '').split(':'))
    return ok(
      MOCK_SERVICES.filter(([code]) => wanted.has(code) || code === 'tiki').map(([code, service, perKg, etd]) => ({
        name: code.toUpperCase(),
        code,
        service,
        description: service,
        cost: Math.round((perKg * kg * (near ? 0.6 : 1)) / 500) * 500,
        etd,
      })),
    )
  }
  return Response.json({ meta: { message: 'Not found (mock)', code: 404, status: 'error' }, data: null }, { status: 404 })
}
