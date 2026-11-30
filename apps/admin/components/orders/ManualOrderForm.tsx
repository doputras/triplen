'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import type { ShippingOption } from '@triplen/db/shipping'
import { Button, DestinationSearch, InlineMessage, TextField, formatIDR, type DestinationOption } from '@triplen/ui'
import { findDestinations, manualShippingOptions, submitManualOrder } from '@/app/(studio)/pesanan/actions'
import { Panel } from '../admin/Panel'
import { SelectField } from '../admin/SelectField'

export type OrderSet = { id: string; name: string; priceIdr: number; variants: { id: string; size: string; available: number }[] }
type Row = { key: number; setId: string; variantId: string; qty: string; price: string }

const CHANNELS = [
  { value: 'whatsapp', label: 'WhatsApp' },
  { value: 'instagram', label: 'Instagram' },
  { value: 'shopee', label: 'Shopee' },
  { value: 'tokopedia', label: 'Tokopedia' },
  { value: 'offline', label: 'Offline' },
]
const PAYMENTS = [
  { value: 'transfer', label: 'Transfer bank' },
  { value: 'cash', label: 'Tunai' },
  { value: 'cod', label: 'COD' },
  { value: 'marketplace', label: 'Marketplace' },
]
const CARD =
  'relative flex min-h-11 cursor-pointer items-center gap-3 rounded-md bg-linen-raised px-4 py-3 shadow-[inset_0_0_0_1px_var(--color-line)] has-checked:shadow-[inset_0_0_0_2px_var(--color-plum)] has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum'
const FIELDSET = 'm-0 flex min-w-0 flex-col gap-3.5 border-0 p-0'
const optionKey = (o: ShippingOption) => `${o.courier}|${o.service}`
const int = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s) : NaN)

function Radio({ name, value, checked, onChange, children }: { name: string; value: string; checked: boolean; onChange: () => void; children: React.ReactNode }) {
  return (
    <label className={CARD}>
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="peer sr-only" />
      <span aria-hidden="true" className="size-5 shrink-0 rounded-full shadow-[inset_0_0_0_1.5px_var(--color-line-strong)] peer-checked:shadow-[inset_0_0_0_6px_var(--color-plum)]" />
      {children}
    </label>
  )
}

/** The "Pesanan manual" form: staff type in an order from WhatsApp, Instagram, a marketplace or the shop floor. */
export function ManualOrderForm({ sets }: { sets: OrderSet[] }) {
  const [state, action, pending] = useActionState(submitManualOrder, null)
  const form = useRef<HTMLFormElement>(null)
  const nextKey = useRef(1)
  const itemsBox = useRef<HTMLFieldSetElement>(null)
  const [v, setV] = useState({
    channel: 'whatsapp',
    contactName: '',
    phone: '',
    addressLine: '',
    district: '',
    city: '',
    province: '',
    postalCode: '',
    addressNote: '',
    discountIdr: '',
    paymentMethod: 'transfer',
    paid: '0',
    otherCourier: '',
    otherService: '',
  })
  const field = (k: keyof typeof v) => ({ name: k, value: v[k], onChange: (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value })) })
  const [rows, setRows] = useState<Row[]>([{ key: 0, setId: '', variantId: '', qty: '1', price: '' }])
  const [destinationId, setDestinationId] = useState('')
  const [options, setOptions] = useState<ShippingOption[]>([])
  const [picked, setPicked] = useState('') // an option key, 'other', or '' before any option exists
  const [fee, setFee] = useState('')
  const [quoting, setQuoting] = useState(false)

  const setOf = (r: Row) => sets.find((s) => s.id === r.setId)
  const variantOf = (r: Row) => setOf(r)?.variants.find((x) => x.id === r.variantId)
  const lines = rows.filter((r) => r.variantId).map((r) => ({ variantId: r.variantId, quantity: int(r.qty), unitPriceIdr: int(r.price) }))
  const duplicate = (r: Row) => r.variantId !== '' && rows.some((o) => o.key !== r.key && o.variantId === r.variantId)
  const hasDuplicate = rows.some(duplicate)
  const subtotal = lines.reduce((n, l) => n + (l.quantity > 0 && l.unitPriceIdr > 0 ? l.quantity * l.unitPriceIdr : 0), 0)
  const discount = int(v.discountIdr || '0') || 0
  const shipping = int(fee) || 0
  const total = subtotal - discount + shipping
  const other = picked === 'other'

  // Live courier options follow the address and the weight of the chosen items. Quoted after a short pause, newest answer wins.
  const quoteKey = JSON.stringify([destinationId, v.city, lines.map((l) => [l.variantId, l.quantity])])
  useEffect(() => {
    if (!v.city.trim()) return
    let stale = false
    const timer = setTimeout(() => {
      setQuoting(true)
      manualShippingOptions({ destinationId: destinationId || undefined, city: v.city, items: lines.filter((l) => l.quantity >= 1).map(({ variantId, quantity }) => ({ variantId, quantity })) })
        .catch((): ShippingOption[] => [])
        .then((quoted) => {
          if (stale) return
          setQuoting(false)
          setOptions(quoted)
          setPicked((cur) => {
            if (cur === 'other') return cur
            const keep = quoted.find((o) => optionKey(o) === cur)
            const next = keep ?? quoted[0]
            if (!keep) setFee(next ? String(next.feeIdr) : '')
            return next ? optionKey(next) : ''
          })
        })
    }, 400)
    return () => {
      stale = true
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- quoteKey stands for destinationId, city and the lines
  }, [quoteKey])

  // After a refusal, move focus to the field the message is about.
  useEffect(() => {
    if (!state?.field) return
    const el = state.field === 'items' ? itemsBox.current : form.current?.elements.namedItem(state.field)
    ;(el as HTMLElement | null)?.focus()
  }, [state])

  const updateRow = (key: number, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)))
  const choose = (o: ShippingOption) => {
    setPicked(optionKey(o))
    setFee(String(o.feeIdr))
  }
  const pickDestination = (d: DestinationOption) => {
    setV((p) => ({ ...p, district: d.district, city: d.city, province: d.province, postalCode: d.postalCode }))
    setDestinationId(d.id)
  }
  const editAddress = (k: 'district' | 'city' | 'province' | 'postalCode') => ({
    name: k,
    value: v[k],
    onChange: (e: { target: { value: string } }) => {
      setV((p) => ({ ...p, [k]: e.target.value }))
      setDestinationId('') // a hand-edited address no longer matches the picked destination
    },
  })

  const chosen = options.find((o) => optionKey(o) === picked)
  const courier = other ? 'other' : (chosen?.courier ?? '')
  const courierService = other ? `${v.otherCourier.trim()} ${v.otherService.trim()}`.trim() : (chosen?.name ?? '')

  return (
    <form ref={form} action={action} noValidate className="grid items-start gap-4 min-[1001px]:grid-cols-[minmax(0,1fr)_340px]">
      <div className="flex min-w-0 flex-col gap-4">
        <Panel title="Saluran">
          <SelectField label="Pesanan masuk dari" {...field('channel')} options={CHANNELS} />
        </Panel>

        <Panel title="Penerima">
          <fieldset className={FIELDSET}>
            <TextField label="Nama penerima" required autoComplete="off" {...field('contactName')} />
            <TextField
              label="Nomor HP"
              required
              inputMode="tel"
              autoComplete="off"
              hint="Untuk Shopee dan Tokopedia, nomor tersamar seperti ******47 boleh diisi apa adanya."
              {...field('phone')}
            />
            <TextField label="Alamat lengkap" hint="Jalan, nomor rumah, RT/RW, nama gedung." required autoComplete="off" {...field('addressLine')} />
            <DestinationSearch
              label="Cari kecamatan atau kode pos"
              hint="Pilih dari daftar: kecamatan, kota, provinsi dan kode pos terisi sendiri."
              search={findDestinations}
              onPick={pickDestination}
            />
            <input type="hidden" name="destinationId" value={destinationId} />
            <div className="grid gap-3.5 sm:grid-cols-2">
              <TextField label="Kecamatan" required autoComplete="off" {...editAddress('district')} />
              <TextField label="Kota / Kabupaten" required autoComplete="off" {...editAddress('city')} />
              <TextField label="Provinsi" required autoComplete="off" {...editAddress('province')} />
              <TextField label="Kode pos" required inputMode="numeric" maxLength={5} autoComplete="off" {...editAddress('postalCode')} />
            </div>
            <TextField label="Catatan alamat (opsional)" maxLength={200} autoComplete="off" {...field('addressNote')} />
          </fieldset>
        </Panel>

        <Panel title="Barang">
          <fieldset ref={itemsBox} tabIndex={-1} className={FIELDSET}>
            {rows.map((r) => {
              const set = setOf(r)
              const variant = variantOf(r)
              return (
                <div key={r.key} className="grid grid-cols-2 items-end gap-3 rounded-md border border-line p-3">
                  <SelectField
                    label="Set"
                    value={r.setId}
                    onChange={(e) => {
                      const s = sets.find((x) => x.id === e.target.value)
                      updateRow(r.key, { setId: e.target.value, variantId: '', price: s ? String(s.priceIdr) : '' })
                    }}
                    options={[{ value: '', label: 'Pilih set' }, ...sets.map((s) => ({ value: s.id, label: s.name }))]}
                    className="col-span-2"
                  />
                  <SelectField
                    label="Ukuran"
                    value={r.variantId}
                    disabled={!set}
                    onChange={(e) => updateRow(r.key, { variantId: e.target.value })}
                    options={[{ value: '', label: 'Pilih ukuran' }, ...(set?.variants ?? []).map((x) => ({ value: x.id, label: `${x.size} · tersedia ${x.available}` }))]}
                    error={duplicate(r) ? 'Ukuran ini sudah ada di daftar' : undefined}
                  />
                  <TextField
                    label="Jumlah"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={variant?.available}
                    value={r.qty}
                    onChange={(e) => updateRow(r.key, { qty: variant && int(e.target.value) > variant.available ? String(variant.available) : e.target.value })}
                  />
                  <TextField label="Harga satuan (Rp)" type="number" inputMode="numeric" min={1} value={r.price} onChange={(e) => updateRow(r.key, { price: e.target.value })} />
                  <Button type="button" variant="quiet" size="sm" disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                    Hapus
                  </Button>
                </div>
              )
            })}
            <div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setRows((rs) => [...rs, { key: nextKey.current++, setId: '', variantId: '', qty: '1', price: '' }])}>
                Tambah barang
              </Button>
            </div>
          </fieldset>
          <input type="hidden" name="items" value={JSON.stringify(lines)} />
        </Panel>

        <Panel title="Diskon">
          <TextField label="Diskon (Rp, opsional)" type="number" inputMode="numeric" min={0} hint="Tidak boleh lebih dari subtotal." {...field('discountIdr')} />
        </Panel>

        <Panel title="Pengiriman">
          <fieldset className={`${FIELDSET} gap-2.5`} aria-busy={quoting}>
            <p aria-live="polite" className="m-0 text-body-sm text-ink-muted">
              {quoting ? 'Menghitung ongkos kirim…' : v.city.trim() ? (destinationId ? null : 'Pilih kecamatan dari daftar untuk tarif kurir yang sesuai alamat.') : 'Isi alamat dulu untuk melihat pilihan kurir.'}
            </p>
            {options.map((o) => (
              <Radio key={optionKey(o)} name="shippingChoice" value={optionKey(o)} checked={picked === optionKey(o)} onChange={() => choose(o)}>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-semibold">{o.name}</span>
                  {o.eta && <span className="block text-body-sm text-ink-muted">{o.eta}</span>}
                </span>
                <span className="text-body font-semibold tabular-nums">{formatIDR(o.feeIdr)}</span>
              </Radio>
            ))}
            <Radio
              name="shippingChoice"
              value="other"
              checked={other}
              onChange={() => {
                setPicked('other')
                setFee('')
              }}
            >
              <span className="text-body font-semibold">Lainnya (kurir diisi sendiri)</span>
            </Radio>
            {other && (
              <div className="grid gap-3.5 sm:grid-cols-2">
                <TextField label="Nama kurir" required autoComplete="off" placeholder="Contoh: Lalamove" {...field('otherCourier')} />
                <TextField label="Layanan" autoComplete="off" placeholder="Contoh: Motor" {...field('otherService')} />
              </div>
            )}
            <TextField label="Ongkir (Rp)" type="number" inputMode="numeric" min={0} name="shippingIdr" value={fee} onChange={(e) => setFee(e.target.value)} hint="Terisi dari pilihan kurir, boleh diubah." />
            <input type="hidden" name="courier" value={courier} />
            <input type="hidden" name="courierService" value={courierService} />
          </fieldset>
        </Panel>

        <Panel title="Pembayaran">
          <fieldset className={FIELDSET}>
            <SelectField label="Metode" {...field('paymentMethod')} options={PAYMENTS} />
            <div role="radiogroup" aria-label="Status pembayaran" className="grid gap-2.5 sm:grid-cols-2">
              <Radio name="paid" value="1" checked={v.paid === '1'} onChange={() => setV((p) => ({ ...p, paid: '1' }))}>
                <span className="text-body font-semibold">Sudah dibayar</span>
              </Radio>
              <Radio name="paid" value="0" checked={v.paid === '0'} onChange={() => setV((p) => ({ ...p, paid: '0' }))}>
                <span className="text-body font-semibold">Belum dibayar</span>
              </Radio>
            </div>
          </fieldset>
        </Panel>
      </div>

      <aside className="flex flex-col gap-4 min-[1001px]:sticky min-[1001px]:top-6">
        <Panel title="Ringkasan">
          <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 text-body-sm tabular-nums">
            <dt className="text-ink-muted">Subtotal</dt>
            <dd className="m-0 text-right">{formatIDR(subtotal)}</dd>
            <dt className="text-ink-muted">Diskon</dt>
            <dd className="m-0 text-right">−{formatIDR(discount)}</dd>
            <dt className="text-ink-muted">Ongkir</dt>
            <dd className="m-0 text-right">{formatIDR(shipping)}</dd>
            <dt className="border-t border-line pt-2 font-bold">Total</dt>
            <dd className="m-0 border-t border-line pt-2 text-right text-[15px] font-bold">{formatIDR(Math.max(0, total))}</dd>
          </dl>
          {state && <div className="mt-3"><InlineMessage tone="danger">{state.error}</InlineMessage></div>}
          <Button type="submit" full className="mt-4" disabled={pending || hasDuplicate || quoting}>
            {pending ? 'Menyimpan…' : 'Buat pesanan'}
          </Button>
        </Panel>
      </aside>
    </form>
  )
}
