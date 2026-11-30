'use client'

import { startTransition, useActionState, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button, InlineMessage, TextField } from '@triplen/ui'
import { saveSet } from '@/app/(studio)/produk/set/actions'
import { AdminIcon } from '../admin/AdminIcon'
import { SelectField } from '../admin/SelectField'
import { cx } from '../admin/cx'
import { CUTS, CUT_CODES, MOTIFS, skuCode, slugify, variantSku, type CutCode, type Motif } from './catalog-rules'
import { SIZE_ORDER, type SizeCode } from './stock'

export type SetValues = {
  name: string
  slug: string
  number: string
  collectionId: string
  pattern: Motif
  sizes: SizeCode[]
  priceIdr: string
  compareAtIdr: string
  weightGrams: string
  isNew: boolean
  isLimited: boolean
  comfortCool: string
  comfortSoft: string
  comfortDrape: string
  description: string
  fabric: string
  status: 'draft' | 'active' | 'archived'
}

const DESCRIPTION_MAX = 400
const FABRIC_MAX = 300
const EMPTY: SetValues = {
  name: '', slug: '', number: '', collectionId: '', pattern: 'gingham', sizes: [...SIZE_ORDER], priceIdr: '', compareAtIdr: '', weightGrams: '300',
  isNew: false, isLimited: false, comfortCool: '3', comfortSoft: '3', comfortDrape: '3', description: '', fabric: '', status: 'draft',
}
const SCORES = ['1', '2', '3', '4', '5'].map((n) => ({ value: n, label: n }))
const CHECK_BOX = 'flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-body font-medium text-ink'

/** A labelled textarea with a live character count. */
function CountedArea({ label, name, value, onChange, max, hint, error, rows = 3 }: { label: string; name: string; value: string; onChange: (v: string) => void; max: number; hint: string; error?: string; rows?: number }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-label font-semibold text-ink">
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        maxLength={max}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={`${id}-msg`}
        className={cx(
          'w-full resize-y rounded-sm border-[1.5px] px-3 py-2.5 text-body text-ink transition-[border-color] duration-200 ease-calm focus-visible:border-plum',
          error ? 'border-danger bg-danger-soft' : 'border-line-strong bg-linen-raised hover:border-ink',
        )}
      />
      <p id={`${id}-msg`} className={cx('mt-2 text-body-sm', error ? 'font-medium text-danger' : 'text-ink-muted')}>
        {error ?? `${hint} ${value.length}/${max} karakter.`}
      </p>
    </div>
  )
}

/**
 * Add a set (`defaultNumber` = the next free N°) or edit one (`set`). On a new set the slug and the SKU code follow the name
 * until they are typed over. The SKU code and the cut are chosen once: every variant SKU (TN-{kode}-{cut}-{size}) and the
 * cutLine / inside texts derive from them, so on edit they are shown locked. Photos and the recipe live on the edit page,
 * below this form. Like CollectionForm, it submits by hand so a refused save keeps what was typed.
 */
export function SetForm({
  set,
  collections,
  defaultNumber,
}: {
  set?: { id: string; values: SetValues; code: string; cut: CutCode }
  collections: { id: string; name: string; status: 'draft' | 'live' }[]
  defaultNumber?: string
}) {
  const [state, dispatch, pending] = useActionState(saveSet, null)
  const form = useRef<HTMLFormElement>(null)
  const v = set?.values ?? { ...EMPTY, number: defaultNumber ?? '' }
  const [name, setName] = useState(v.name)
  const [slug, setSlug] = useState(v.slug)
  const [slugEdited, setSlugEdited] = useState(!!set)
  const [code, setCode] = useState(set?.code ?? '')
  const [codeEdited, setCodeEdited] = useState(false)
  const [cut, setCut] = useState<CutCode>(set?.cut ?? 'SSSL')
  const [description, setDescription] = useState(v.description)
  const [fabric, setFabric] = useState(v.fabric)
  const sizesId = useId()
  const err = (field: string) => (state?.ok === false && state.field === field ? state.error : undefined)

  // Move focus to the field the message is about (the first control with that name: the first size for the sizes).
  useEffect(() => {
    if (state?.ok !== false || !state.field) return
    form.current?.querySelector<HTMLElement>(`[name="${state.field}"]`)?.focus()
  }, [state])

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    startTransition(() => dispatch(data))
  }

  return (
    <form ref={form} onSubmit={submit} className="flex max-w-xl flex-col gap-4">
      {set && <input type="hidden" name="id" value={set.id} />}
      <TextField
        label="Nama set"
        name="name"
        value={name}
        onChange={(e) => {
          setName(e.target.value)
          if (!slugEdited) setSlug(slugify(e.target.value))
          if (!set && !codeEdited) setCode(skuCode(e.target.value))
        }}
        error={err('name')}
        required
        maxLength={60}
        autoComplete="off"
        hint="Nama di toko dan di Studio, misalnya Sky Gingham Set."
      />
      <TextField
        label="Slug"
        name="slug"
        value={slug}
        onChange={(e) => {
          setSlug(e.target.value)
          setSlugEdited(e.target.value !== '') // emptied: follow the name again
        }}
        error={err('slug')}
        required
        maxLength={60}
        autoComplete="off"
        spellCheck={false}
        hint={`Alamat set di toko: /set/${slug || '…'}. Mengubahnya mematikan alamat yang lama.`}
      />
      <div className="grid grid-cols-1 gap-4 min-[500px]:grid-cols-2">
        <TextField label="N° set" name="number" defaultValue={v.number} error={err('number')} required inputMode="numeric" maxLength={2} autoComplete="off" hint="Tertera di hang tag." />
        <SelectField
          label="Koleksi"
          name="collectionId"
          defaultValue={v.collectionId}
          error={err('collectionId')}
          options={[{ value: '', label: 'Tanpa koleksi' }, ...collections.map((c) => ({ value: c.id, label: c.status === 'live' ? c.name : `${c.name} (draf)` }))]}
          hint="Set tampil di toko hanya jika koleksinya live."
        />
      </div>
      <div className="grid grid-cols-1 gap-4 min-[500px]:grid-cols-2">
        <SelectField label="Motif" name="pattern" defaultValue={v.pattern} error={err('pattern')} options={MOTIFS.map((m) => ({ value: m.value, label: m.label }))} hint="Dipakai filter motif di toko." />
        {set ? (
          <TextField label="Potongan" defaultValue={`${CUTS[set.cut].label} (${set.cut})`} disabled hint="Terkunci, karena SKU setiap ukuran memakai potongan ini." />
        ) : (
          <SelectField
            label="Potongan"
            name="cut"
            value={cut}
            onChange={(e) => setCut(e.target.value as CutCode)}
            error={err('cut')}
            options={CUT_CODES.map((c) => ({ value: c, label: CUTS[c].label }))}
            hint={`Tertulis di toko: ${CUTS[cut].inside}.`}
          />
        )}
      </div>
      {set ? (
        <TextField label="Kode SKU" value={set.code} disabled hint="Terkunci, karena SKU setiap ukuran memakai kode ini." />
      ) : (
        <TextField
          label="Kode SKU"
          name="code"
          value={code}
          onChange={(e) => {
            setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))
            setCodeEdited(e.target.value !== '') // emptied: follow the name again
          }}
          error={err('code')}
          required
          maxLength={4}
          autoComplete="off"
          spellCheck={false}
          hint={`4 huruf, otomatis dari nama. SKU ukuran M: ${variantSku(code || 'KODE', cut, 'M')}. Tidak bisa diubah setelah set dibuat.`}
        />
      )}

      <fieldset className="m-0 min-w-0 border-0 p-0" aria-describedby={sizesId}>
        <legend className="mb-2 p-0 text-label font-semibold text-ink">Ukuran</legend>
        <div className="-m-1 flex flex-wrap gap-1.5 p-1">
          {SIZE_ORDER.map((s) => (
            <label
              key={s}
              className={cx(
                'relative inline-flex min-h-11 min-w-16 cursor-pointer items-center justify-center gap-1.5 rounded-sm px-3 text-body-sm font-semibold transition-colors duration-200 ease-calm',
                'bg-linen-raised text-ink inset-ring-[1.5px] inset-ring-line hover:inset-ring-ink',
                'has-checked:bg-plum has-checked:text-on-plum has-checked:inset-ring-plum',
                'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-plum',
              )}
            >
              <input type="checkbox" name="sizes" value={s} defaultChecked={v.sizes.includes(s)} className="peer sr-only" />
              <span className="hidden peer-checked:inline-flex">
                <AdminIcon name="check" size={14} strokeWidth={2.6} />
              </span>
              {s}
            </label>
          ))}
        </div>
        <p id={sizesId} className={cx('mt-2 text-body-sm', err('sizes') ? 'font-medium text-danger' : 'text-ink-muted')}>
          {err('sizes') ?? (set ? 'Ukuran yang punya stok, ditahan pesanan atau riwayat stok tidak bisa dihapus. Ukuran baru dibuat dengan stok 0.' : 'Setiap ukuran dibuat dengan stok 0. Stok masuk lewat Terima barang.')}
        </p>
      </fieldset>

      <div className="grid grid-cols-1 gap-4 min-[500px]:grid-cols-2">
        <TextField label="Harga (Rp)" name="priceIdr" defaultValue={v.priceIdr} error={err('priceIdr')} required inputMode="numeric" autoComplete="off" hint="Rupiah utuh, misalnya 289000." />
        <TextField label="Harga coret (opsional)" name="compareAtIdr" defaultValue={v.compareAtIdr} error={err('compareAtIdr')} inputMode="numeric" autoComplete="off" hint="Harga sebelum diskon, harus lebih besar dari harga." />
      </div>
      <TextField label="Berat (gram)" name="weightGrams" defaultValue={v.weightGrams} error={err('weightGrams')} required inputMode="numeric" maxLength={4} autoComplete="off" hint="Satu set yang sudah dikemas, 50 sampai 5000. Dipakai menghitung ongkir." />

      <div className="flex flex-wrap gap-x-6">
        <label className={CHECK_BOX}>
          <input type="checkbox" name="isNew" defaultChecked={v.isNew} className="size-5 accent-plum" />
          Tandai Baru
        </label>
        <label className={CHECK_BOX}>
          <input type="checkbox" name="isLimited" defaultChecked={v.isLimited} className="size-5 accent-plum" />
          Tandai Limited
        </label>
      </div>

      <fieldset className="m-0 min-w-0 border-0 p-0">
        <legend className="mb-2 p-0 text-label font-semibold text-ink">Rasa kain (1 sampai 5)</legend>
        <div className="grid grid-cols-3 gap-3">
          <SelectField label="Sejuk" name="comfortCool" defaultValue={v.comfortCool} error={err('comfortCool')} options={SCORES} />
          <SelectField label="Lembut" name="comfortSoft" defaultValue={v.comfortSoft} error={err('comfortSoft')} options={SCORES} />
          <SelectField label="Jatuh" name="comfortDrape" defaultValue={v.comfortDrape} error={err('comfortDrape')} options={SCORES} />
        </div>
      </fieldset>

      <CountedArea label="Deskripsi" name="description" value={description} onChange={setDescription} max={DESCRIPTION_MAX} hint="Cerita singkat tentang set ini di halaman produk." error={err('description')} />
      <CountedArea label="Keterangan kain" name="fabric" value={fabric} onChange={setFabric} max={FABRIC_MAX} hint="Bahan, berat kain dan cara merawat." error={err('fabric')} rows={2} />

      {set ? (
        <SelectField
          label="Status"
          name="status"
          defaultValue={v.status}
          error={err('status')}
          options={[
            { value: 'draft', label: 'Draf (tidak tampil di toko)' },
            { value: 'active', label: 'Aktif (tampil di toko)' },
            { value: 'archived', label: 'Diarsipkan (disembunyikan)' },
          ]}
          hint="Aktif butuh minimal satu foto dan satu ukuran, dan baru tampil di toko jika koleksinya live. Set tidak dihapus, hanya diarsipkan."
        />
      ) : (
        <p className="m-0 text-body-sm text-ink-muted">Set baru berstatus draf. Tambahkan foto di halaman ubah, lalu jadikan aktif.</p>
      )}

      {state?.ok === false && !state.field && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      {state?.ok === true && <InlineMessage tone="success">{state.message}</InlineMessage>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Menyimpan…' : set ? 'Simpan perubahan' : 'Tambah set'}
      </Button>
    </form>
  )
}
