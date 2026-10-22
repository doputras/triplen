'use client'

import { useActionState, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { isBandungArea, shippingOptions, type ShippingOption } from '@triplen/db/shipping'
import { Button, DestinationSearch, InlineMessage, TextField, destinationText, formatIDR, type DestinationOption } from '@triplen/ui'
import { courierOptions, findDestinations } from '@/app/actions/shipping'
import { submitCheckout } from './actions'
import { ArrowRightIcon } from './icons'
import { OrderSummary, summaryRows, type SummaryLine } from './OrderSummary'
import { PhoneField } from './PhoneField'
import { SummaryToggle } from './SummaryToggle'

export type CheckoutValues = Record<'name' | 'whatsapp' | 'email' | 'addressLine' | 'district' | 'city' | 'province' | 'postalCode' | 'addressNote' | 'courier' | 'service' | 'destinationId', string>
export type BagTotals = { count: number; subtotalIdr: number; discountIdr: number; voucherCode: string | null; giftWrap: boolean }

const LEGEND = 'serif mb-3.5 p-0 text-[22px] leading-7 font-[420]'
const FIELDSET = 'm-0 flex min-w-0 flex-col gap-3.5 border-0 p-0'
const VISIBLE_OPTIONS = 5

const optionKey = (o: ShippingOption) => `${o.courier}|${o.service}`

/**
 * Step 1: contact, address and courier. A real <form action>, so it still submits without JavaScript.
 * `initialOptions` are the couriers for the saved address, quoted on the server; `notice` is a message about the
 * courier group to show on arrival (the pay step sent the customer back because the service went away).
 */
export function CheckoutForm({
  initial,
  initialOptions,
  notice,
  lines,
  totals,
}: {
  initial: CheckoutValues
  initialOptions: ShippingOption[]
  notice?: string
  lines: SummaryLine[]
  totals: BagTotals
}) {
  const [state, formAction, pending] = useActionState(submitCheckout, { values: initial, ...(notice ? { field: 'shipping', message: notice } : {}) })
  const form = useRef<HTMLFormElement>(null)
  const v = state.values
  // The four address fields are controlled so a picked destination can fill them; typing in any of them drops the pick.
  const [address, setAddress] = useState({ district: v.district ?? '', city: v.city ?? '', province: v.province ?? '', postalCode: v.postalCode ?? '' })
  const [destinationId, setDestinationId] = useState(v.destinationId ?? '')
  const [picked, setPicked] = useState(v.shipping ?? (v.courier ? `${v.courier}|${v.service ?? ''}` : ''))
  // Quoted on the server: for the saved address at first (or the failed submit's, on a no-JS re-render), then per picked destination.
  const [options, setOptions] = useState(state.options ?? initialOptions)
  const [quoting, setQuoting] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const quoteSeq = useRef(0) // only the newest quote may land: a slower, earlier answer is dropped
  const [seen, setSeen] = useState(state)
  if (state !== seen) {
    setSeen(state)
    if (state.options) setOptions(state.options) // a failed submit says which couriers this address really gets
  }

  function edit(field: keyof typeof address) {
    return (e: ChangeEvent<HTMLInputElement>) => {
      const next = { ...address, [field]: e.target.value }
      setAddress(next)
      setDestinationId('')
      quoteSeq.current++
      setQuoting(false)
      setOptions(shippingOptions(next.city)) // with no picked destination the list follows the typed city
    }
  }

  function pickDestination(d: DestinationOption) {
    setAddress({ district: d.district, city: d.city, province: d.province, postalCode: d.postalCode })
    setDestinationId(d.id)
    const n = ++quoteSeq.current
    setQuoting(true)
    courierOptions(d.id, d.city)
      .catch((): ShippingOption[] => [])
      .then((quoted) => {
        if (n !== quoteSeq.current) return
        setOptions(quoted.length ? quoted : shippingOptions(d.city))
        setQuoting(false)
      })
  }

  // The picked service, or the first option until a pick is valid. A bag saved before services existed has none: the courier's first.
  const [pickedCourier, pickedService] = picked.split('|')
  const courier = options.find((o) => o.courier === pickedCourier && (!pickedService || o.service === pickedService)) ?? options[0]
  const visible = options.filter((o, i) => showAll || i < VISIBLE_OPTIONS || o === courier)
  const total = totals.subtotalIdr - totals.discountIdr + courier.feeIdr

  // After a failed submit, move focus to the field the message is about.
  useEffect(() => {
    if (!state.field) return
    const el = form.current?.elements.namedItem(state.field)
    ;(el instanceof RadioNodeList ? (el[0] as HTMLElement) : (el as HTMLElement | null))?.focus()
  }, [state])

  // The button that listed the rest has just gone: keep keyboard focus in the group, on the first courier it revealed.
  useEffect(() => {
    if (!showAll) return
    const radios = form.current?.elements.namedItem('shipping')
    if (radios instanceof RadioNodeList) (radios[VISIBLE_OPTIONS] as HTMLElement | undefined)?.focus()
  }, [showAll])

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
            <DestinationSearch
              label="Cari kecamatan atau kode pos"
              hint="Pilih dari daftar: kecamatan, kota, provinsi dan kode pos terisi sendiri."
              search={findDestinations}
              onPick={pickDestination}
              defaultValue={destinationId ? destinationText(address) : ''}
            />
            <input type="hidden" name="destinationId" value={destinationId} />
            <div className="grid gap-3.5 sm:grid-cols-2">
              <TextField
                label="Kecamatan"
                error={err('district')}
                name="district"
                autoComplete="address-level3"
                required
                value={address.district}
                onChange={edit('district')}
              />
              <TextField
                label="Kota / Kabupaten"
                hint="Contoh: Kota Bandung."
                error={err('city')}
                name="city"
                autoComplete="address-level2"
                required
                value={address.city}
                onChange={edit('city')}
              />
              <TextField
                label="Provinsi"
                error={err('province')}
                name="province"
                autoComplete="address-level1"
                required
                value={address.province}
                onChange={edit('province')}
              />
              <TextField
                label="Kode pos"
                error={err('postalCode')}
                name="postalCode"
                autoComplete="postal-code"
                inputMode="numeric"
                maxLength={5}
                required
                value={address.postalCode}
                onChange={edit('postalCode')}
              />
            </div>
            <TextField label="Catatan untuk kurir (opsional)" error={err('addressNote')} name="addressNote" maxLength={200} defaultValue={v.addressNote} />
          </fieldset>

          <fieldset className={`${FIELDSET} gap-2.5`} aria-busy={quoting}>
            <legend className={LEGEND}>Pengiriman</legend>
            {err('shipping') && <InlineMessage tone="danger">{err('shipping')}</InlineMessage>}
            {/* Always in the page so screen readers announce the change; empty:-mb-2.5 cancels the flex gap while it is empty. */}
            <p aria-live="polite" className="m-0 text-body-sm text-ink-muted empty:-mb-2.5">
              {quoting ? 'Menghitung ongkos kirim…' : destinationId ? null : 'Pilih kecamatan dari daftar untuk ongkos kirim sesuai alamatmu.'}
            </p>
            {visible.map((o) => (
              <label
                key={optionKey(o)}
                className="relative flex cursor-pointer items-center gap-3.5 rounded-md bg-linen-raised px-4 py-3.5 shadow-[inset_0_0_0_1px_var(--color-line)] transition-shadow duration-200 ease-calm has-checked:shadow-[inset_0_0_0_2px_var(--color-plum)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum"
              >
                <input
                  type="radio"
                  name="shipping"
                  value={optionKey(o)}
                  checked={o === courier}
                  onChange={() => setPicked(optionKey(o))}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className="size-5 shrink-0 rounded-full shadow-[inset_0_0_0_1.5px_var(--color-line-strong)] peer-checked:shadow-[inset_0_0_0_6px_var(--color-plum)]"
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold">{o.name}</span>
                  {o.eta && <span className="block text-body-sm text-ink-muted">{o.eta}</span>}
                </span>
                <span className="text-body font-semibold tabular-nums">{formatIDR(o.feeIdr)}</span>
              </label>
            ))}
            {visible.length < options.length && (
              <Button type="button" variant="secondary" size="sm" full onClick={() => setShowAll(true)}>
                Tampilkan semua kurir ({options.length})
              </Button>
            )}
            {!isBandungArea(address.city) && <p className="m-0 text-body-sm text-ink-muted">GoSend Same Day hanya untuk area Bandung dan Cimahi.</p>}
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
          <Button type="submit" size="lg" full disabled={pending || quoting}>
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
