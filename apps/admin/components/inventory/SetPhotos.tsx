'use client'

import { useActionState, useEffect, useRef, useState, useTransition } from 'react'
import { Button, InlineMessage } from '@triplen/ui'
import { addSetPhoto, moveSetPhoto, removeSetPhoto, type PartState } from '@/app/(studio)/produk/set/actions'
import { MAX_IMAGE_BYTES } from '@/lib/image-check'
import { ProductThumb } from '../admin/ProductThumb'
import { cx } from '../admin/cx'
import { MAX_PHOTOS } from './catalog-rules'

const ICON_BTN =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm bg-linen-raised text-body-sm font-semibold text-ink inset-ring-[1.5px] inset-ring-line transition-colors duration-200 ease-calm enabled:hover:bg-linen disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum'

/** The set's photos, first = the main one on the store: upload one at a time, move up or down, remove. */
export function SetPhotos({ productId, images }: { productId: string; images: string[] }) {
  const [state, dispatch, uploading] = useActionState(addSetPhoto.bind(null, productId), null)
  const [change, setChange] = useState<PartState>(null)
  const [busy, startChange] = useTransition()
  const [tooBig, setTooBig] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const full = images.length >= MAX_PHOTOS
  const shown = change ?? state

  useEffect(() => {
    if (state?.ok === true && input.current) input.current.value = ''
  }, [state])

  const run = (act: () => Promise<PartState>) => startChange(async () => setChange(await act()))

  return (
    <div className="flex flex-col gap-4">
      {images.length > 0 && (
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {images.map((url, i) => (
            <li key={url} className="flex flex-wrap items-center gap-3 rounded-sm border border-line bg-linen-raised p-2">
              <ProductThumb image={url} width={56} />
              <span className="min-w-0 flex-1 text-body-sm font-semibold">{i === 0 ? 'Foto utama' : `Foto ${i + 1}`}</span>
              <div className="flex gap-1.5">
                <button type="button" className={ICON_BTN} disabled={busy || i === 0} aria-label={`Geser foto ${i + 1} ke atas`} onClick={() => run(() => moveSetPhoto(productId, url, 'up'))}>
                  ↑
                </button>
                <button type="button" className={ICON_BTN} disabled={busy || i === images.length - 1} aria-label={`Geser foto ${i + 1} ke bawah`} onClick={() => run(() => moveSetPhoto(productId, url, 'down'))}>
                  ↓
                </button>
                <button type="button" className={cx(ICON_BTN, 'px-3 text-danger')} disabled={busy} aria-label={`Hapus foto ${i + 1}`} onClick={() => run(() => removeSetPhoto(productId, url))}>
                  Hapus
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <form
        action={(data) => {
          setChange(null)
          dispatch(data)
        }}
        className="flex flex-col gap-3"
      >
        <label htmlFor="set-photo" className="text-label font-semibold text-ink">
          Tambah foto ({images.length}/{MAX_PHOTOS})
        </label>
        <input
          ref={input}
          id="set-photo"
          name="photo"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setTooBig(!!e.target.files?.[0] && e.target.files[0].size > MAX_IMAGE_BYTES)}
          aria-describedby="set-photo-msg"
          className="block min-h-11 w-full rounded-sm border-[1.5px] border-line-strong bg-linen-raised text-body-sm text-ink file:mr-3 file:min-h-11 file:cursor-pointer file:border-0 file:bg-oat file:px-4 file:text-body-sm file:font-semibold file:text-ink focus-visible:border-plum disabled:opacity-50"
        />
        <p id="set-photo-msg" className={cx('m-0 text-body-sm', tooBig ? 'font-medium text-danger' : 'text-ink-muted')}>
          {tooBig ? 'Ukuran foto maksimal 5 MB.' : full ? `Sudah ${MAX_PHOTOS} foto, yang paling banyak. Hapus satu kalau mau menggantinya.` : 'JPG, PNG atau WebP, maksimal 5 MB, satu foto setiap kali. Foto pertama tampil di kartu toko.'}
        </p>
        <Button type="submit" variant="secondary" disabled={uploading || busy || tooBig} className="self-start">
          {uploading ? 'Mengunggah…' : 'Unggah foto'}
        </Button>
      </form>
      {shown?.ok === false && <InlineMessage tone="danger">{shown.error}</InlineMessage>}
      {shown?.ok === true && <InlineMessage tone="success">{shown.message}</InlineMessage>}
    </div>
  )
}
