// Pure shipping helpers: client components import this file, so no database or network here.
// Live RajaOngkir rates, their cache and the dev mock are in ./shipping-rates (server only).

/** One way to ship: a courier code (RajaOngkir's jne, jnt…, or gosend) plus one of its services. */
export type ShippingOption = { courier: string; service: string; name: string; short: string; eta: string; feeIdr: number }

/** A RajaOngkir destination: `district` is the kecamatan. */
export type Destination = { id: string; label: string; district: string; city: string; province: string; postalCode: string }

// The checkout design's flat rates: what the store charges when live rates are unavailable.
const FLAT: ShippingOption[] = [
  { courier: 'sicepat', service: 'BEST', name: 'SiCepat BEST', short: 'SiCepat', eta: 'Estimasi tiba 1–2 hari', feeIdr: 22_000 },
  { courier: 'jne', service: 'REG', name: 'JNE Reguler', short: 'JNE', eta: 'Estimasi tiba 2–3 hari', feeIdr: 18_000 },
  { courier: 'jnt', service: 'EZ', name: 'J&T Express', short: 'J&T', eta: 'Estimasi tiba 2–4 hari', feeIdr: 17_000 },
]

// RajaOngkir has no same-day courier: GoSend stays a flat Bandung-area rate next to the live options.
export const GOSEND: ShippingOption = {
  courier: 'gosend',
  service: 'Same Day',
  name: 'GoSend Same Day',
  short: 'GoSend',
  eta: 'Tiba hari ini sebelum 21.00 · area Bandung',
  feeIdr: 25_000,
}

/** The couriers we offer from RajaOngkir, by its codes, with the names customers know. Edit here to add or drop one. */
export const COURIERS: Record<string, string> = {
  jne: 'JNE',
  jnt: 'J&T',
  sicepat: 'SiCepat',
  anteraja: 'AnterAja',
  pos: 'POS Indonesia',
  ninja: 'Ninja Xpress',
  lion: 'Lion Parcel',
  ide: 'ID Express',
}

export const PACKAGING_GRAMS = 100

const BANDUNG_AREA = new Set(['bandung', 'bandung barat', 'cimahi'])

/** Kota/Kabupaten Bandung, Bandung Barat or Cimahi, however the customer writes it. */
export function isBandungArea(city: string): boolean {
  const name = city
    .toLowerCase()
    .replace(/^\s*(kota|kabupaten|kab\.?)\s+/, '')
    .replace(/\s+/g, ' ')
    .trim()
  return BANDUNG_AREA.has(name)
}

/** GoSend first for the Bandung area, then the given options in their order. */
export function withGoSend(options: ShippingOption[], city: string): ShippingOption[] {
  return isBandungArea(city) ? [GOSEND, ...options] : options
}

/** The flat-rate list for this city (GoSend only around Bandung). */
export function shippingOptions(city: string): ShippingOption[] {
  return withGoSend(FLAT, city)
}

/** Throws when the courier isn't offered for this city. */
export function shippingOption(courier: string, city: string): ShippingOption {
  const option = shippingOptions(city).find((o) => o.courier === courier)
  if (!option) throw new Error(`Courier ${courier} is not offered for ${city}`)
  return option
}

export function shippingFee(courier: string, city: string): number {
  return shippingOption(courier, city).feeIdr
}

/** Parcel weight in whole kilograms, as couriers bill it: every set plus packaging, rounded up, at least 1 kg. */
export function parcelKg(lines: { weightGrams: number; quantity: number }[]): number {
  const grams = lines.reduce((n, l) => n + l.weightGrams * l.quantity, 0) + PACKAGING_GRAMS
  return Math.max(1, Math.ceil(grams / 1000))
}

/** RajaOngkir's etd ("2-3 day", "1 days", "2") as the checkout's line; empty when the courier gives none. */
export function etaLabel(etd: unknown): string {
  const m = String(etd ?? '').match(/(\d+)(?:\s*-\s*(\d+))?/)
  if (!m) return ''
  return m[2] && m[2] !== m[1] ? `Estimasi tiba ${m[1]}–${m[2]} hari` : `Estimasi tiba ${m[1]} hari`
}

type Json = Record<string, unknown>
const rows = (json: unknown): Json[] => {
  const data = (json as { data?: unknown } | null)?.data
  return Array.isArray(data) ? (data.filter((x) => x && typeof x === 'object') as Json[]) : []
}
const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '')

/** calculate/domestic-cost → our options: curated couriers only, priced, cheapest first. */
export function parseCosts(json: unknown): ShippingOption[] {
  return rows(json)
    .flatMap((r): ShippingOption[] => {
      const courier = str(r.code).toLowerCase()
      const service = str(r.service)
      const fee = Number(r.cost)
      const short = COURIERS[courier]
      if (!short || !service || !Number.isInteger(fee) || fee <= 0) return []
      return [{ courier, service, name: `${short} ${service}`, short, eta: etaLabel(r.etd), feeIdr: fee }]
    })
    .sort((a, b) => a.feeIdr - b.feeIdr)
}

const placeName = (s: string) => s.toLowerCase().replace(/^\s*(kec\.?|kecamatan)\s+/, '').replace(/\s+/g, ' ').trim()

/**
 * The destination id for an address whose postal code was searched: among the results, those with the same postal code
 * and kecamatan (case, "Kec." and spacing ignored). The submitted id stays when it is one of them; otherwise the first
 * match wins, so a hidden field edited by hand can't buy another place's rate. null: the search worked and nothing
 * matches. `found` null means the search is unavailable: the submitted id is kept as is (undefined without one) and
 * quoting falls back to the flat rates.
 */
export function matchDestination(found: Destination[] | null, address: { postalCode: string; district: string }, submittedId?: string): string | null | undefined {
  if (!found) return submittedId
  const matches = found.filter((d) => d.postalCode === address.postalCode && placeName(d.district) === placeName(address.district))
  if (!matches.length) return null
  return matches.find((d) => d.id === submittedId)?.id ?? matches[0].id
}

const titleCase = (s: string) => s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase())

/** destination/domestic-destination → destinations. Accepts both field namings seen in the docs (province_name / province). */
export function parseDestinations(json: unknown): Destination[] {
  return rows(json).flatMap((r): Destination[] => {
    const id = str(r.id)
    const district = str(r.district_name ?? r.district)
    const city = str(r.city_name ?? r.city)
    if (!id || !district || !city) return []
    return [
      {
        id,
        label: str(r.label) || [r.subdistrict_name ?? r.subdistrict, district, city, r.province_name ?? r.province, r.zip_code].map(str).filter(Boolean).join(', '),
        district: titleCase(district),
        city: titleCase(city),
        province: titleCase(str(r.province_name ?? r.province)),
        postalCode: str(r.zip_code),
      },
    ]
  })
}
