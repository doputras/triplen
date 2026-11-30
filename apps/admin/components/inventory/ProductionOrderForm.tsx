'use client'

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from 'react'
import { Button, InlineMessage, TextField } from '@triplen/ui'
import { createOrder } from '@/app/(studio)/produk/produksi/actions'
import { SelectField } from '../admin/SelectField'
import { SIZE_ORDER } from './stock'

type SetOption = { id: string; name: string; sizes: string[] }
type TailorOption = { id: string; name: string; area: string | null }

/**
 * A new production order: set, tailor, pieces per size the set offers, fee per piece, due date, note. It submits by hand so a
 * refused save keeps what was typed. Any stock role may enter the fee; it is shown back to the finance roles only.
 */
export function ProductionOrderForm({ sets, tailors }: { sets: SetOption[]; tailors: TailorOption[] }) {
  const [state, dispatch, pending] = useActionState(createOrder, null)
  const form = useRef<HTMLFormElement>(null)
  const [setId, setSetId] = useState('')
  const sizes = SIZE_ORDER.filter((s) => sets.find((o) => o.id === setId)?.sizes.includes(s))
  const err = (field: string) => (state?.ok === false && state.field === field ? state.error : undefined)

  // Move focus to the field the message is about.
  useEffect(() => {
    if (state?.ok !== false || !state.field) return
    const el = form.current?.elements.namedItem(state.field === 'quantities' ? `qty_${sizes[0]}` : state.field)
    ;(el as HTMLElement | null)?.focus()
  }, [state]) // eslint-disable-line react-hooks/exhaustive-deps -- focus only when a new message arrives

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    startTransition(() => dispatch(new FormData(e.currentTarget)))
  }

  return (
    <form ref={form} onSubmit={submit} className="flex max-w-xl flex-col gap-4">
      <SelectField
        label="Set"
        name="productId"
        value={setId}
        onChange={(e) => setSetId(e.target.value)}
        error={err('productId')}
        required
        options={[{ value: '', label: 'Pilih set' }, ...sets.map((s) => ({ value: s.id, label: s.name }))]}
      />
      <SelectField
        label="Penjahit"
        name="tailorId"
        defaultValue=""
        error={err('tailorId')}
        required
        hint={tailors.length ? undefined : 'Belum ada penjahit aktif. Tambahkan lewat tab Mitra.'}
        options={[{ value: '', label: 'Pilih penjahit' }, ...tailors.map((t) => ({ value: t.id, label: t.area ? `${t.name} · ${t.area}` : t.name }))]}
      />
      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-label font-semibold text-ink">Jumlah per ukuran</legend>
        {sizes.length === 0 ? (
          <p className="m-0 text-body-sm text-ink-muted">Pilih set dulu, lalu isi jumlah untuk setiap ukurannya.</p>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(88px,1fr))] gap-3">
            {sizes.map((s) => (
              <TextField key={`${setId}-${s}`} label={s} name={`qty_${s}`} type="number" inputMode="numeric" min={0} step={1} autoComplete="off" />
            ))}
          </div>
        )}
        {err('quantities') && <p className="mt-2 mb-0 text-body-sm font-medium text-danger">{err('quantities')}</p>}
      </fieldset>
      <TextField label="Ongkos jahit per potong, Rp (opsional)" name="feePerPiece" type="number" inputMode="numeric" min={0} step={1} autoComplete="off" error={err('feePerPiece')} />
      <TextField label="Target selesai (opsional)" name="dueDate" type="date" error={err('dueDate')} />
      <TextField label="Catatan (opsional)" name="note" maxLength={300} autoComplete="off" error={err('note')} />
      {state?.ok === false && !state.field && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Menyimpan…' : 'Buat PO'}
      </Button>
    </form>
  )
}
