'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { isBandungArea, shippingOptions } from '@triplen/db/shipping'
import { Button, InlineMessage, TextField, formatIDR } from '@triplen/ui'
import { submitCheckout } from './actions'
import { ArrowRightIcon } from './icons'
import { OrderSummary, summaryRows, type SummaryLine } from './OrderSummary'
import { PhoneField } from './PhoneField'
import { SummaryToggle } from './SummaryToggle'

export type CheckoutValues = Record<'name' | 'whatsapp' | 'email' | 'addressLine' | 'district' | 'city' | 'province' | 'postalCode' | 'addressNote' | 'courier', string>
export type BagTotals = { count: number; subtotalIdr: number; discountIdr: number; voucherCode: string | null; giftWrap: boolean }

const LEGEND = 'serif mb-3.5 p-0 text-[22px] leading-7 font-[420]'
const FIELDSET = 'm-0 flex min-w-0 flex-col gap-3.5 border-0 p-0'

/** Step 1: contact, address and courier. A real <form action>, so it still submits without JavaScript. */
export function CheckoutForm({ initial, lines, totals }: { initial: CheckoutValues; lines: SummaryLine[]; totals: BagTotals }) {
  const [state, formAction, pending] = useActionState(submitCheckout, { values: initial })
  const form = useRef<HTMLFormElement>(null)
  const v = state.values
  const [city, setCity] = useState(v.city ?? '')
  const [picked, setPicked] = useState(v.courier ?? '')

  // The courier list follows the city: GoSend is Bandung-area only. Until a pick is valid, the first option stands in.
  const options = shippingOptions(city)
  const courier = options.find((o) => o.courier === picked) ?? options[0]
  const total = totals.subtotalIdr - totals.discountIdr + courier.feeIdr

  // After a failed submit, move focus to the field the message is about.
  useEffect(() => {
    if (!state.field) return
    const el = form.current?.elements.namedItem(state.field)
    ;(el instanceof RadioNodeList ? (el[0] as HTMLElement) : (el as HTMLElement | null))?.focus()
  }, [state])

  const err = (field: string) => (state.field === field ? state.message : undefined)

  return (
    <>
      <SummaryToggle lines={lines} count={totals.count} totalIdr={total} />
      <form
        ref={form}
        action={formAction}
        noValidate
        className="grid items-start gap-x-[clamp(28px,4vw,56px)] gap-y-7 pt-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:pt-8"
      >
        <div className="flex min-w-0 flex-col gap-7">
          <fieldset className={FIELDSET}>
            <legend className={LEGEND}>Kontak</legend>
            <PhoneField defaultValue={v.whatsapp} error={err('whatsapp')} hint="Kami kirim nomor resi dan kabar pesanan lewat WhatsApp." />
            <TextField
              label="Email (untuk invoice)"
              hint="Boleh dikosongkan."
              error={err('email')}
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={v.email}
            />
          </fieldset>

          <fieldset className={FIELDSET}>
            <legend className={LEGEND}>Alamat pengiriman</legend>
            <TextField label="Nama penerima" error={err('name')} name="name" autoComplete="name" required defaultValue={v.name} />
            <TextField
              label="Alamat lengkap"
              hint="Jalan, nomor rumah, RT/RW, nama gedung."
              error={err('addressLine')}
              name="addressLine"
              autoComplete="street-address"
              required
              defaultValue={v.addressLine}
            />
            <div className="grid gap-3.5 sm:grid-cols-2">
              <TextField label="Kecamatan" error={err('district')} name="district" autoComplete="address-level3" required defaultValue={v.district} />
              <TextField
                label="Kota / Kabupaten"
                hint="Contoh: Kota Bandung."
                error={err('city')}
                name="city"
                autoComplete="address-level2"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
              />
              <TextField label="Provinsi" error={err('province')} name="province" autoComplete="address-level1" required defaultValue={v.province} />
              <TextField
                label="Kode pos"
                error={err('postalCode')}
                name="postalCode"
                autoComplete="postal-code"
                inputMode="numeric"
                maxLength={5}
                required
                defaultValue={v.postalCode}
              />
            </div>
            <TextField label="Catatan untuk kurir (opsional)" error={err('addressNote')} name="addressNote" maxLength={200} defaultValue={v.addressNote} />
          </fieldset>

          <fieldset className={`${FIELDSET} gap-2.5`}>
            <legend className={LEGEND}>Pengiriman</legend>
            {options.map((o) => (
              <label
                key={o.courier}
                className="relative flex cursor-pointer items-center gap-3.5 rounded-md bg-linen-raised px-4 py-3.5 shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow duration-200 ease-calm has-checked:shadow-[inset_0_0_0_2px_var(--color-plum)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum"
              >
                <input
                  type="radio"
                  name="courier"
                  value={o.courier}
                  checked={courier.courier === o.courier}
                  onChange={() => setPicked(o.courier)}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="size-5 shrink-0 rounded-full shadow-[inset_0_0_0_1.5px_var(--color-line-strong)] peer-checked:shadow-[inset_0_0_0_6px_var(--color-plum)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold">{o.name}</span>
                  <span className="block text-body-sm text-ink-muted">{o.eta}</span>
                </span>
                <span className="text-body font-semibold tabular-nums">{formatIDR(o.feeIdr)}</span>
              </label>
            ))}
            {!isBandungArea(city) && <p className="m-0 text-body-sm text-ink-muted">GoSend Same Day hanya untuk area Bandung dan Cimahi.</p>}
            {err('courier') && (
              <InlineMessage tone="danger" className="mt-1">
                {err('courier')}
              </InlineMessage>
            )}
          </fieldset>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:rounded-md lg:border lg:border-line lg:bg-linen-raised lg:p-6">
          <div className="rounded-md border border-line bg-linen-raised p-4 lg:border-0 lg:bg-transparent lg:p-0">
            <OrderSummary
              lines={lines}
              rows={summaryRows({ ...totals, shippingLabel: `Ongkos kirim · ${courier.short}`, shippingIdr: courier.feeIdr })}
              totalLabel="Total"
              totalIdr={total}
            />
          </div>
          {state.message && !state.field && <InlineMessage tone="danger">{state.message}</InlineMessage>}
          <Button type="submit" size="lg" full disabled={pending}>
            <span className="inline-flex items-center gap-2.5">
              Lanjut ke pembayaran
              <ArrowRightIcon size={18} />
            </span>
          </Button>
        </aside>
      </form>
    </>
  )
}
