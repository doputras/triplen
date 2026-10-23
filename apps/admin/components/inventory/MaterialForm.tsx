'use client'

import { startTransition, useActionState, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button, InlineMessage, PatternSwatch, TextField } from '@triplen/ui'
import { saveMaterial } from '@/app/(studio)/produk/bahan/actions'
import { MAX_IMAGE_BYTES } from '@/lib/image-check'
import { SelectField } from '../admin/SelectField'
import { cx } from '../admin/cx'
import { KIND_LABEL, SWATCH_OPTIONS, swatchMode, type SwatchMode } from './materials'

export type MaterialValues = {
  name: string
  kind: keyof typeof KIND_LABEL
  /** The stored swatch: a key, a #hex colour, a photo URL, or empty. */
  swatch: string
  reorderBelow: string
  supplierId: string
  note: string
}

const EMPTY: MaterialValues = { name: '', kind: 'fabric', swatch: '', reorderBelow: '', supplierId: '', note: '' }
const MODES: { mode: SwatchMode; label: string }[] = [
  { mode: 'none', label: 'Tanpa' },
  { mode: 'key', label: 'Pola' },
  { mode: 'hex', label: 'Warna' },
  { mode: 'photo', label: 'Foto kain' },
]
const UNITS = [
  { value: 'm', label: 'Meter (m)' },
  { value: 'pcs', label: 'Buah (pcs)' },
]

/**
 * Add a material (no `material`) or edit one. Stock and cost are not here: they change only through movements, so a new
 * material starts at 0. `swatchSrc` is the stored swatch as the admin can show it (a dev upload lives on the store).
 * Like CollectionForm, it submits by hand so a refused save keeps what was typed, including the chosen photo.
 */
export function MaterialForm({
  material,
  suppliers,
}: {
  material?: { id: string; unit: 'm' | 'pcs'; values: MaterialValues; swatchSrc: string }
  suppliers: { id: string; name: string; active: boolean }[]
}) {
  const [state, dispatch, pending] = useActionState(saveMaterial, null)
  const form = useRef<HTMLFormElement>(null)
  const photo = useRef<HTMLInputElement>(null)
  const id = useId()
  const v = material?.values ?? EMPTY
  const stored = swatchMode(v.swatch)
  const [mode, setMode] = useState<SwatchMode>(stored)
  const [key, setKey] = useState<string>(stored === 'key' ? v.swatch : SWATCH_OPTIONS[0].key)
  const [hex, setHex] = useState(stored === 'hex' && /^#[0-9a-f]{6}$/i.test(v.swatch) ? v.swatch : '#c9b8a6')
  const [picked, setPicked] = useState<string>() // blob: URL of a photo chosen but not saved yet
  const [photoError, setPhotoError] = useState<string>()
  const err = (field: string) => (state?.ok === false && state.field === field ? state.error : undefined)
  const swatchError = mode === 'photo' ? (photoError ?? err('swatchPhoto')) : mode === 'key' ? err('swatchKey') : mode === 'hex' ? err('swatchHex') : undefined

  // A saved photo is on the server now, so the preview of the picked one goes (adjusting state while rendering, not in an effect).
  const [seen, setSeen] = useState(state)
  if (state !== seen) {
    setSeen(state)
    if (state?.ok === true) setPicked(undefined)
  }

  // Move focus to the field the message is about; a saved photo is on the server now, so the input lets go of it.
  useEffect(() => {
    if (state?.ok === true && photo.current) photo.current.value = ''
    if (state?.ok !== false || !state.field) return
    ;(form.current?.elements.namedItem(state.field) as HTMLElement | null)?.focus()
  }, [state])
  useEffect(() => () => (picked ? URL.revokeObjectURL(picked) : undefined), [picked])

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (mode === 'photo' && photoError) return photo.current?.focus()
    const data = new FormData(e.currentTarget)
    if (mode !== 'photo') data.delete('swatchPhoto') // a photo picked and then given up is not sent
    startTransition(() => dispatch(data))
  }

  const previewValue = mode === 'key' ? key : mode === 'hex' ? hex : mode === 'photo' && stored === 'photo' ? material?.swatchSrc : undefined

  return (
    <form ref={form} onSubmit={submit} className="flex max-w-xl flex-col gap-4">
      {material && <input type="hidden" name="id" value={material.id} />}
      <TextField label="Nama bahan" name="name" defaultValue={v.name} error={err('name')} required maxLength={80} autoComplete="off" hint="Misalnya Katun gingham sky atau Kancing batok." />
      <div className="grid grid-cols-1 gap-4 min-[500px]:grid-cols-2">
        <SelectField
          label="Jenis"
          name="kind"
          defaultValue={v.kind}
          error={err('kind')}
          options={(Object.keys(KIND_LABEL) as (keyof typeof KIND_LABEL)[]).map((k) => ({ value: k, label: KIND_LABEL[k] }))}
        />
        {material ? (
          <TextField label="Satuan" defaultValue={UNITS.find((u) => u.value === material.unit)?.label} disabled hint="Tidak bisa diubah, karena stok dan resep menghitung dengannya." />
        ) : (
          <SelectField label="Satuan" name="unit" defaultValue="m" error={err('unit')} options={UNITS} />
        )}
      </div>

      <fieldset className="m-0 flex min-w-0 flex-col gap-3 border-0 p-0">
        <legend className="mb-2 p-0 text-label font-semibold text-ink">Tampilan kain (opsional)</legend>
        <div className="-m-1 flex flex-wrap gap-1.5 p-1">
          {MODES.map((m) => (
            <label
              key={m.mode}
              className={cx(
                'relative inline-flex min-h-11 cursor-pointer items-center rounded-sm px-3 text-body-sm font-semibold transition-colors duration-200 ease-calm',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum',
                mode === m.mode ? 'bg-plum text-on-plum' : 'bg-linen-raised text-ink inset-ring-[1.5px] inset-ring-line hover:bg-linen',
              )}
            >
              <input type="radio" name="swatchMode" value={m.mode} checked={mode === m.mode} onChange={() => setMode(m.mode)} className="sr-only" />
              {m.label}
            </label>
          ))}
        </div>
        {/* All three controls stay in the page (hidden, not removed), so switching ways does not lose a choice or a picked photo. */}
        <div hidden={mode !== 'key'}>
          <SelectField label="Pola" name="swatchKey" value={key} onChange={(e) => setKey(e.target.value)} options={SWATCH_OPTIONS.map((o) => ({ value: o.key, label: o.label }))} />
        </div>
        <div hidden={mode !== 'hex'}>
          <label htmlFor={`${id}-hex`} className="mb-2 block text-label font-semibold text-ink">
            Warna
          </label>
          <input
            id={`${id}-hex`}
            name="swatchHex"
            type="color"
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            className="block h-11 w-20 cursor-pointer rounded-sm border-[1.5px] border-line-strong bg-linen-raised p-1 hover:border-ink"
          />
        </div>
        <div hidden={mode !== 'photo'}>
          <label htmlFor={`${id}-photo`} className="mb-2 block text-label font-semibold text-ink">
            {stored === 'photo' ? 'Ganti foto kain (opsional)' : 'Foto kain'}
          </label>
          <input
            ref={photo}
            id={`${id}-photo`}
            name="swatchPhoto"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0]
              // Checked before the upload, so Next's generic body-limit error never shows.
              setPhotoError(file && file.size > MAX_IMAGE_BYTES ? 'Ukuran foto maksimal 5 MB.' : undefined)
              setPicked(file ? URL.createObjectURL(file) : undefined)
            }}
            aria-invalid={swatchError ? true : undefined}
            aria-describedby={`${id}-swatch-msg`}
            className={cx(
              'block min-h-11 w-full rounded-sm border-[1.5px] bg-linen-raised text-body-sm text-ink transition-[border-color] duration-200 ease-calm focus-visible:border-plum',
              'file:mr-3 file:min-h-11 file:cursor-pointer file:border-0 file:bg-oat file:px-4 file:text-body-sm file:font-semibold file:text-ink',
              swatchError ? 'border-danger bg-danger-soft' : 'border-line-strong hover:border-ink',
            )}
          />
        </div>
        <div className="flex items-center gap-3">
          {mode === 'photo' && picked ? (
            // PatternSwatch only takes http(s) or site-relative URLs, not the blob: URL of a photo that is not saved yet.
            <span className="inline-flex rounded-full border border-line bg-linen-raised p-px" role="img" aria-label="Foto kain yang dipilih">
              <span className="block size-10 rounded-full bg-cover bg-center inset-ring-1 inset-ring-ink/10" style={{ backgroundImage: `url("${picked}")` }} />
            </span>
          ) : previewValue ? (
            <PatternSwatch swatch={previewValue} size={40} label="Contoh tampilan kain" />
          ) : null}
          <p id={`${id}-swatch-msg`} className={cx('m-0 text-body-sm', swatchError ? 'font-medium text-danger' : 'text-ink-muted')}>
            {swatchError ??
              (mode === 'photo'
                ? 'JPG, PNG atau WebP, maksimal 5 MB. Foto yang sudah tersimpan dipakai terus kalau kamu tidak memilih yang baru.'
                : 'Dipakai sebagai contoh kain di daftar bahan, dan di toko kalau ini kain utama sebuah set.')}
          </p>
        </div>
      </fieldset>

      <TextField
        label="Batas menipis (opsional)"
        name="reorderBelow"
        inputMode="decimal"
        defaultValue={v.reorderBelow}
        error={err('reorderBelow')}
        maxLength={12}
        autoComplete="off"
        hint="Stok di batas ini atau di bawahnya ditandai menipis. Pakai satuan bahan, misalnya 20 atau 2,5. Kosongkan kalau tidak perlu."
      />
      <SelectField
        label="Pemasok (opsional)"
        name="supplierId"
        defaultValue={v.supplierId}
        error={err('supplierId')}
        hint={suppliers.length ? undefined : 'Belum ada pemasok aktif. Tambahkan lewat tab Mitra.'}
        options={[{ value: '', label: 'Tanpa pemasok' }, ...suppliers.map((s) => ({ value: s.id, label: s.active ? s.name : `${s.name} (nonaktif)` }))]}
      />
      <TextField label="Catatan (opsional)" name="note" defaultValue={v.note} error={err('note')} maxLength={300} autoComplete="off" />
      {state?.ok === false && !state.field && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      {state?.ok === true && <InlineMessage tone="success">{state.message}</InlineMessage>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Menyimpan…' : material ? 'Simpan perubahan' : 'Tambah bahan'}
      </Button>
    </form>
  )
}
