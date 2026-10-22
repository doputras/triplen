import type { Courier } from './schema'

export type ShippingOption = { courier: Courier; name: string; short: string; eta: string; feeIdr: number }

// ponytail: flat rates from the checkout design. Swap for live rates per destination and weight
// (Biteship or RajaOngkir) when shipping costs start to matter; keep the same return shape.
const OPTIONS: ShippingOption[] = [
  { courier: 'gosend', name: 'GoSend Same Day', short: 'GoSend', eta: 'Tiba hari ini sebelum 21.00 · area Bandung', feeIdr: 25_000 },
  { courier: 'sicepat', name: 'SiCepat BEST', short: 'SiCepat', eta: 'Estimasi tiba 1–2 hari', feeIdr: 22_000 },
  { courier: 'jne', name: 'JNE Reguler', short: 'JNE', eta: 'Estimasi tiba 2–3 hari', feeIdr: 18_000 },
  { courier: 'jnt', name: 'J&T Express', short: 'J&T', eta: 'Estimasi tiba 2–4 hari', feeIdr: 17_000 },
]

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

/** Couriers offered for this city, in display order. GoSend is Bandung-area only. */
export function shippingOptions(city: string): ShippingOption[] {
  return isBandungArea(city) ? OPTIONS : OPTIONS.filter((o) => o.courier !== 'gosend')
}

/** Throws when the courier isn't offered for this city. */
export function shippingOption(courier: Courier, city: string): ShippingOption {
  const option = shippingOptions(city).find((o) => o.courier === courier)
  if (!option) throw new Error(`Courier ${courier} is not offered for ${city}`)
  return option
}

export function shippingFee(courier: Courier, city: string): number {
  return shippingOption(courier, city).feeIdr
}
