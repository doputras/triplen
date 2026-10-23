'use client'

import { startTransition, useActionState, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button, InlineMessage, TextField } from '@triplen/ui'
import { saveCollection } from '@/app/(studio)/produk/koleksi/actions'
import { MAX_IMAGE_BYTES } from '@/lib/image-check'
import { SelectField } from '../admin/SelectField'
import { cx } from '../admin/cx'
import { slugify } from './catalog-rules'

export type CollectionValues = {
  name: string
  slug: string
  number: string
  eyebrow: string
  headline: string
  headlineAccent: string
  blurb: string
  ctaLabel: string
  status: 'draft' | 'live'
  sortOrder: string
}

const BLURB_MAX = 160
const EMPTY: CollectionValues = { name: '', slug: '', number: '', eyebrow: '', headline: '', headlineAccent: '', blurb: '', ctaLabel: 'Lihat koleksi', status: 'draft', sortOrder: '' }

/**
 * Add a collection (`defaultNumber` = the next free N°) or edit one. On a new collection the slug follows the name until it
 * is typed over; Urutan is only asked on edit (a new collection goes on top). The form submits by hand instead of through
 * the `action` prop because React clears the form after an action, and a refused save would also drop the chosen photo.
 */
export function CollectionForm({ collection, defaultNumber }: { collection?: { id: string; values: CollectionValues }; defaultNumber?: string }) {
  const [state, dispatch, pending] = useActionState(saveCollection, null)
  const form = useRef<HTMLFormElement>(null)
  const photo = useRef<HTMLInputElement>(null)
  const photoId = useId()
  const v = collection?.values ?? { ...EMPTY, number: defaultNumber ?? '' }
  const [name, setName] = useState(v.name)
  const [slug, setSlug] = useState(v.slug)
  const [slugEdited, setSlugEdited] = useState(!!collection)
  const [blurb, setBlurb] = useState(v.blurb)
  const [photoError, setPhotoError] = useState<string>()
  const err = (field: string) => (state?.ok === false && state.field === field ? state.error : undefined)
  const imageError = photoError ?? err('image')

  // Move focus to the field the message is about; a saved photo is on the server now, so the input lets go of it.
  useEffect(() => {
    if (state?.ok === true && photo.current) photo.current.value = ''
    if (state?.ok !== false || !state.field) return
    ;(form.current?.elements.namedItem(state.field) as HTMLElement | null)?.focus()
  }, [state])

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (photoError) return photo.current?.focus()
    const data = new FormData(e.currentTarget)
    startTransition(() => dispatch(data))
  }

  return (
    <form ref={form} onSubmit={submit} className="flex max-w-xl flex-col gap-4">
      {collection && <input type="hidden" name="id" value={collection.id} />}
      <TextField
        label="Nama koleksi"
        name="name"
        value={name}
        onChange={(e) => {
          setName(e.target.value)
          if (!slugEdited) setSlug(slugify(e.target.value))
        }}
        error={err('name')}
        required
        maxLength={60}
        autoComplete="off"
        hint="Nama di Studio dan di halaman koleksi, misalnya Edisi musim hujan."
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
        hint={`Alamat halaman koleksi di toko: /koleksi/${slug || '…'}. Mengubahnya mematikan alamat yang lama.`}
      />
      <div className="grid grid-cols-1 gap-4 min-[500px]:grid-cols-2">
        <TextField
          label="N° edisi"
          name="number"
          defaultValue={v.number}
          error={err('number')}
          required
          inputMode="numeric"
          maxLength={2}
          autoComplete="off"
          hint="Tertera di kupon koleksi."
        />
        {collection && (
          <TextField
            label="Urutan"
            name="sortOrder"
            type="number"
            inputMode="numeric"
            step={1}
            defaultValue={v.sortOrder}
            error={err('sortOrder')}
            required
            hint="Makin kecil makin atas di toko."
          />
        )}
      </div>
      <TextField label="Baris pembuka" name="eyebrow" defaultValue={v.eyebrow} error={err('eyebrow')} required maxLength={60} autoComplete="off" hint="Teks kecil di atas judul banner, misalnya Untuk malam hujan." />
      <TextField label="Judul banner" name="headline" defaultValue={v.headline} error={err('headline')} required maxLength={80} autoComplete="off" hint="Misalnya Satin plum yang jatuh." />
      <TextField label="Kata miring (opsional)" name="headlineAccent" defaultValue={v.headlineAccent} error={err('headlineAccent')} maxLength={40} autoComplete="off" hint="Ditulis miring setelah judul, misalnya pelan." />
      <div>
        <label htmlFor={`${photoId}-blurb`} className="mb-2 block text-label font-semibold text-ink">
          Deskripsi singkat (opsional)
        </label>
        <textarea
          id={`${photoId}-blurb`}
          name="blurb"
          rows={3}
          maxLength={BLURB_MAX}
          value={blurb}
          onChange={(e) => setBlurb(e.target.value)}
          aria-invalid={err('blurb') ? true : undefined}
          aria-describedby={`${photoId}-blurb-msg`}
          className={cx(
            'w-full resize-y rounded-sm border-[1.5px] px-3 py-2.5 text-body text-ink transition-[border-color] duration-200 ease-calm focus-visible:border-plum',
            err('blurb') ? 'border-danger bg-danger-soft' : 'border-line-strong bg-linen-raised hover:border-ink',
          )}
        />
        <p id={`${photoId}-blurb-msg`} className={cx('mt-2 text-body-sm', err('blurb') ? 'font-medium text-danger' : 'text-ink-muted')}>
          {err('blurb') ?? `Paragraf pendek di banner beranda. ${blurb.length}/${BLURB_MAX} karakter.`}
        </p>
      </div>
      <TextField label="Teks tombol" name="ctaLabel" defaultValue={v.ctaLabel} error={err('ctaLabel')} required maxLength={30} autoComplete="off" />
      <div>
        <label htmlFor={photoId} className="mb-2 block text-label font-semibold text-ink">
          {collection ? 'Ganti foto banner (opsional)' : 'Foto banner'}
        </label>
        <input
          ref={photo}
          id={photoId}
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required={!collection}
          onChange={(e) => {
            const file = e.target.files?.[0]
            // Checked before the upload, so Next's generic body-limit error never shows.
            setPhotoError(file && file.size > MAX_IMAGE_BYTES ? 'Ukuran foto maksimal 5 MB.' : undefined)
          }}
          aria-invalid={imageError ? true : undefined}
          aria-describedby={`${photoId}-msg`}
          className={cx(
            'block min-h-11 w-full rounded-sm border-[1.5px] bg-linen-raised text-body-sm text-ink transition-[border-color] duration-200 ease-calm focus-visible:border-plum',
            'file:mr-3 file:min-h-11 file:cursor-pointer file:border-0 file:bg-oat file:px-4 file:text-body-sm file:font-semibold file:text-ink',
            imageError ? 'border-danger bg-danger-soft' : 'border-line-strong hover:border-ink',
          )}
        />
        <p id={`${photoId}-msg`} className={cx('mt-2 text-body-sm', imageError ? 'font-medium text-danger' : 'text-ink-muted')}>
          {imageError ?? 'JPG, PNG atau WebP, maksimal 5 MB. Foto lanskap, sebaiknya lebar minimal 1200 px.'}
        </p>
      </div>
      <SelectField
        label="Status"
        name="status"
        defaultValue={v.status}
        error={err('status')}
        options={[
          { value: 'draft', label: 'Draf (tidak tampil di toko)' },
          { value: 'live', label: 'Live (tampil di toko)' },
        ]}
        hint="Koleksi live tampil di toko begitu punya minimal satu set aktif."
      />
      {state?.ok === false && !state.field && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      {state?.ok === true && <InlineMessage tone="success">{state.message}</InlineMessage>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Menyimpan…' : collection ? 'Simpan perubahan' : 'Tambah koleksi'}
      </Button>
    </form>
  )
}
