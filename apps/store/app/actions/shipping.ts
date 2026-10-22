'use server'

import { quoteShipping, searchDestinations, type ShippingOption } from '@triplen/db'
import type { DestinationSearchResult } from '@triplen/ui'
import { getBag } from '@/lib/bag'

// Both answer only a visitor with something in the bag: the courier API has a daily quota, and these are public endpoints.

const UNAVAILABLE = 'Pencarian alamat sedang tidak tersedia. Isi kecamatan, kota, provinsi dan kode pos sendiri.'

/** The checkout's "Kecamatan atau kode pos" search. */
export async function findDestinations(query: unknown): Promise<DestinationSearchResult> {
  if (typeof query !== 'string' || query.length > 60 || !(await getBag())?.lines.length) return { ok: true, results: [] }
  const results = await searchDestinations(query)
  return results ? { ok: true, results } : { ok: false, message: UNAVAILABLE }
}

/** Courier options for the bag going to this destination: live rates (cached), or the flat list when unavailable. */
export async function courierOptions(destinationId: unknown, city: unknown): Promise<ShippingOption[]> {
  if (typeof destinationId !== 'string' || typeof city !== 'string') return []
  const bag = await getBag()
  if (!bag?.lines.length) return []
  return (await quoteShipping({ destinationId: destinationId.slice(0, 40), city: city.slice(0, 80), kg: bag.kg })).options
}
