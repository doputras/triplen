'use server'

import { redirect } from 'next/navigation'
import type { ShippingOption } from '@triplen/db/shipping'
import { saveCheckout } from '@/app/actions/checkout'

export type CheckoutFormState = {
  message?: string
  field?: string
  /** The couriers the address really gets, when the chosen one isn't offered: the form lists these, with or without JavaScript. */
  options?: ShippingOption[]
  /** What the customer typed, so a failed submit doesn't empty the form. */
  values: Record<string, string>
}

/**
 * The checkout form's action. Wraps saveCheckout so the form works as a plain <form> without JavaScript:
 * on success it redirects (a 303), on failure it renders the same form again with the message.
 */
export async function submitCheckout(_previous: CheckoutFormState, formData: FormData): Promise<CheckoutFormState> {
  const result = await saveCheckout(formData)
  if (result.ok) redirect('/checkout/bayar')
  const values = Object.fromEntries([...formData].filter((e): e is [string, string] => typeof e[1] === 'string' && !e[0].startsWith('$ACTION')))
  return { message: result.message, field: result.field, options: result.options, values }
}
