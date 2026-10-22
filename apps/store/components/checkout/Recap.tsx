import Link from 'next/link'
import type { CheckoutDetails } from '@triplen/db'
import type { ShippingOption } from '@triplen/db/shipping'
import { displayWhatsapp } from './summary'

/** Contact, address and courier from step 1, each with a way back to change it. */
export function Recap({ details, courier }: { details: CheckoutDetails; courier: ShippingOption }) {
  const rows = [
    { label: 'Kontak', value: [displayWhatsapp(details.whatsapp), details.email].filter(Boolean).join(' · ') },
    { label: 'Kirim ke', value: `${details.name}, ${details.addressLine}, ${details.district}, ${details.city} ${details.postalCode}` },
    { label: 'Kurir', value: [courier.name, courier.eta].filter(Boolean).join(' · ') },
  ]
  return (
    <dl className="m-0 rounded-md border border-line bg-linen-raised text-label">
      {rows.map((r) => (
        <div key={r.label} className="flex gap-4 border-b border-line px-5 py-4 last:border-b-0">
          <dt className="w-[90px] shrink-0 text-ink-muted">{r.label}</dt>
          <dd className="m-0 min-w-0 flex-1 break-words">{r.value}</dd>
          <Link href="/checkout" aria-label={`Ubah ${r.label.toLowerCase()}`} className="font-semibold">
            Ubah
          </Link>
        </div>
      ))}
    </dl>
  )
}
