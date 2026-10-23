'use client'

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, InlineMessage, TextField } from '@triplen/ui'
import { recordMovement } from '@/app/(studio)/produk/bahan/actions'
import { SelectField } from '../admin/SelectField'
import { cx } from '../admin/cx'

type Kind = 'purchase' | 'production' | 'adjustment'

const KINDS: { kind: Kind; label: string; submit: string }[] = [
  { kind: 'purchase', label: 'Terima bahan', submit: 'Catat bahan masuk' },
  { kind: 'production', label: 'Kirim ke penjahit', submit: 'Catat pengiriman' },
  { kind: 'adjustment', label: 'Stok opname', submit: 'Simpan stok opname' },
]

export type OpenOrderOption = { id: string; number: string; setName: string; tailorName: string }

/**
 * Terima bahan, Kirim ke penjahit or Stok opname for one material, as one form with a switch for the kind. Only the fields of
 * the chosen kind are in the page, so only they are sent. It submits by hand so a refused save keeps what was typed; a saved
 * one clears the fields.
 */
export function MaterialMovementForm({
  materialId,
  unit,
  supplierId,
  suppliers,
  orders,
}: {
  materialId: string
  unit: 'm' | 'pcs'
  /** The material's own supplier, preselected for Terima bahan. */
  supplierId: string | null
  suppliers: { id: string; name: string; active: boolean }[]
  orders: OpenOrderOption[]
}) {
  const [state, dispatch, pending] = useActionState(recordMovement, null)
  const form = useRef<HTMLFormElement>(null)
  const [kind, setKind] = useState<Kind>('purchase')
  const err = (field: string) => (state?.ok === false && state.field === field ? state.error : undefined)

  // A saved movement empties the fields (a new key remounts them); adjusting state while rendering, not in an effect.
  const [seen, setSeen] = useState(state)
  const [saved, setSaved] = useState(0)
  if (state !== seen) {
    setSeen(state)
    if (state?.ok === true) setSaved((n) => n + 1)
  }

  // Move focus to the field the message is about.
  useEffect(() => {
    if (state?.ok !== false || !state.field) return
    ;(form.current?.elements.namedItem(state.field) as HTMLElement | null)?.focus()
  }, [state])

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    startTransition(() => dispatch(new FormData(e.currentTarget)))
  }

  const adjusting = kind === 'adjustment'

  return (
    <form ref={form} onSubmit={submit} className="flex max-w-xl flex-col gap-4">
      <input type="hidden" name="materialId" value={materialId} />
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-label font-semibold text-ink">Yang mau kamu catat</legend>
        <div className="-m-1 flex flex-wrap gap-1.5 p-1">
          {KINDS.map((k) => (
            <label
              key={k.kind}
              className={cx(
                'relative inline-flex min-h-11 cursor-pointer items-center rounded-sm px-3 text-body-sm font-semibold transition-colors duration-200 ease-calm',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum',
                kind === k.kind ? 'bg-plum text-on-plum' : 'bg-linen-raised text-ink inset-ring-[1.5px] inset-ring-line hover:bg-linen',
              )}
            >
              <input type="radio" name="kind" value={k.kind} checked={kind === k.kind} onChange={() => setKind(k.kind)} className="sr-only" />
              {k.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div key={saved} className="flex flex-col gap-4">
        {kind === 'purchase' && (
          <SelectField
            label="Pemasok"
            name="supplierId"
            defaultValue={supplierId ?? ''}
            error={err('supplierId')}
            required
            hint={suppliers.length ? undefined : 'Belum ada pemasok aktif. Tambahkan lewat tab Mitra.'}
            options={[{ value: '', label: 'Pilih pemasok' }, ...suppliers.map((s) => ({ value: s.id, label: s.active ? s.name : `${s.name} (nonaktif)` }))]}
          />
        )}
        {kind === 'production' && (
          <SelectField
            label="PO penjahit"
            name="productionOrderId"
            defaultValue=""
            error={err('productionOrderId')}
            required
            hint={orders.length ? 'Penjahitnya mengikuti PO yang kamu pilih.' : 'Belum ada PO yang berjalan. Buat dulu di tab Produksi.'}
            options={[{ value: '', label: 'Pilih PO' }, ...orders.map((o) => ({ value: o.id, label: `${o.number} · ${o.setName} · ${o.tailorName}` }))]}
          />
        )}
        <TextField
          label={kind === 'purchase' ? `Jumlah diterima (${unit})` : kind === 'production' ? `Jumlah dikirim (${unit})` : `Selisih (+ atau −, dalam ${unit})`}
          name="quantity"
          inputMode={adjusting ? undefined : 'decimal'} // the decimal keypad on iOS has no minus key
          autoComplete="off"
          maxLength={12}
          required
          error={err('quantity')}
          hint={adjusting ? 'Isi minus untuk mengurangi, misalnya −2,5 untuk sisa potongan yang terbuang.' : 'Boleh pakai koma, misalnya 2,5.'}
        />
        {kind === 'purchase' && (
          <TextField
            label={`Harga per ${unit} (Rp)`}
            name="unitPrice"
            type="number"
            inputMode="numeric"
            step={1}
            min={0}
            required
            error={err('unitPrice')}
            hint="Harga rata-rata bahan ikut diperbarui."
          />
        )}
        <TextField label="Catatan (opsional)" name="note" maxLength={200} autoComplete="off" error={err('note')} />
      </div>

      {state?.ok === false && !state.field && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      {state?.ok === true && <InlineMessage tone="success">{state.message}</InlineMessage>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Menyimpan…' : KINDS.find((k) => k.kind === kind)!.submit}
      </Button>
    </form>
  )
}
