'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Fragment, useState, useTransition } from 'react'
import { Icon, InlineMessage, SizePicker, formatIDR } from '@triplen/ui'
import { addToBag } from '@/app/actions/bag'
import { PhotoCrop, CROPS } from '../catalog/PhotoCrop'
import { ProductBadge } from '../catalog/ProductBadge'
import { useSetBook } from './SetBook'

const FRAME =
  'shadow-[inset_0_0_0_6px_var(--color-linen-raised),inset_0_0_0_7px_var(--color-line),0_20px_40px_-24px_rgb(0_0_0/0.3)] lg:shadow-[inset_0_0_0_7px_var(--color-linen-raised),inset_0_0_0_8px_var(--color-line),0_24px_48px_-30px_rgb(0_0_0/0.3)]'

const BUTTON =
  'inline-flex min-h-13 flex-1 items-center justify-center gap-2.5 rounded-sm border-[1.5px] border-transparent text-body font-semibold transition-[background-color,color] duration-200 ease-calm active:translate-y-px lg:min-h-[54px] lg:basis-[220px]'
const BUTTON_STATE = {
  idle: 'bg-plum text-on-plum shadow-piping enabled:hover:bg-plum-deep enabled:hover:text-on-plum-deep enabled:hover:shadow-piping-deep disabled:cursor-not-allowed disabled:bg-oat disabled:text-ink-muted disabled:shadow-none',
  busy: 'cursor-wait bg-oat text-ink-muted',
  added: 'cursor-default bg-success-soft text-success',
}

/**
 * The open page of the Buku set: photos, description, comfort scales, sizes and add-to-bag for the set
 * chosen in the fan. Mobile is a compact card (thumbnail beside the title); from lg it is two columns.
 */
export function Spotlight() {
  const { selected: p } = useSetBook()
  const [size, setSize] = useState('M')
  const [addedId, setAddedId] = useState<string | null>(null)
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null)
  const [pending, startTransition] = useTransition()

  // The size chosen for another set may be sold out here: then nothing is selected until the customer picks one.
  const chosen = p.variants.find((v) => v.size === size && v.available > 0)
  const added = !!chosen && addedId === chosen.id
  const error = failed && failed.id === chosen?.id ? failed.message : null
  const state = pending ? 'busy' : added ? 'added' : 'idle'

  function add() {
    if (!chosen || pending || added) return
    const id = chosen.id
    startTransition(async () => {
      const result = await addToBag(id)
      if (result.ok) {
        setAddedId(id)
        setFailed(null)
      } else {
        setFailed({ id, message: result.message })
      }
    })
  }

  return (
    <section
      aria-live="polite"
      aria-label="Set yang dibuka"
      className="relative z-20 mx-auto -mt-[104px] max-w-[1180px] px-3.5 md:px-[clamp(16px,4vw,32px)] lg:-mt-[130px]"
    >
      <div
        className={`grid grid-cols-[112px_minmax(0,1fr)] gap-x-3 gap-y-3.5 rounded-md bg-linen-raised p-[18px] lg:grid-cols-2 lg:gap-[clamp(24px,4vw,56px)] lg:p-[clamp(20px,3.4vw,44px)] ${FRAME}`}
      >
        <div className="col-start-1 row-start-1 lg:flex lg:gap-3">
          <div className="relative h-[140px] overflow-hidden rounded-[6px] bg-oat lg:h-auto lg:flex-1 lg:aspect-[4/5]">
            <Image src={p.image} alt={p.name} fill sizes="(min-width: 1024px) 30vw, 112px" className="object-cover" />
          </div>
          <div className="hidden basis-[26%] flex-col gap-3 lg:flex">
            {([CROPS.collar, CROPS.hem] as const).map((c) => (
              <div key={c.position} className="relative aspect-[4/5] w-full overflow-hidden rounded-[6px] bg-oat">
                <PhotoCrop src={p.image} sizes="160px" {...c} />
              </div>
            ))}
          </div>
        </div>

        {/* From lg this wrapper is the right-hand column; below lg its children are grid items of the card. */}
        <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4">
          <div className="col-start-2 row-start-1 flex min-w-0 flex-col gap-1 lg:contents">
            <div className="order-1 flex items-center justify-between">
              <span className="eyebrow text-[10px] text-ink-muted lg:text-[11px]">Set no. {p.number}</span>
              {p.badge === 'limited' && <ProductBadge badge="limited" />}
            </div>
            <h2 className="serif order-2 m-0 text-[22px] leading-[26px] font-[420] lg:-mt-1.5 lg:text-[clamp(32px,3.2vw,46px)] lg:leading-[1.05] lg:font-[380]">
              {p.name}
            </h2>
            <div className="order-4 text-caption text-ink-muted lg:text-body-sm">
              <span className="hidden lg:inline">Dalam satu set: </span>
              {p.inside}
            </div>
            <dl className="order-5 m-0 mt-1.5 grid grid-cols-[52px_1fr] items-center gap-x-2 gap-y-1 text-caption lg:mt-0 lg:grid-cols-[90px_1fr] lg:gap-x-3.5 lg:gap-y-2 lg:border-y lg:border-line lg:py-3.5 lg:text-body-sm">
              {(['Sejuk', 'Lembut', 'Jatuh'] as const).map((label, i) => (
                <Fragment key={label}>
                  <dt className="text-ink-muted">{label}</dt>
                  <dd className="m-0">
                    <span role="img" aria-label={`${label} ${p.comfort[i]} dari 5`} className="flex items-center gap-1 lg:gap-[5px]">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span
                          key={n}
                          className={`size-2 rounded-full lg:size-2.5 ${n <= p.comfort[i] ? 'bg-plum' : 'inset-ring-[1.5px] inset-ring-line-strong'}`}
                        />
                      ))}
                    </span>
                  </dd>
                </Fragment>
              ))}
            </dl>
          </div>

          <p className="order-3 col-span-2 m-0 text-[14px] leading-[22px] lg:text-body-lg">{p.description}</p>

          <div className="relative order-6 col-span-2">
            <Link
              href={`/set/${p.slug}#ukuran`}
              className="absolute top-0 right-0 -mt-3 inline-flex min-h-11 items-center rounded-xs text-body-sm font-semibold text-plum underline underline-offset-[3px]"
            >
              Tabel ukuran
            </Link>
            <SizePicker
              name="spotlight-size"
              sizes={p.variants.map((v) => ({ size: v.size, available: v.available > 0 }))}
              value={chosen?.size ?? null}
              onChange={setSize}
              note={chosen ? undefined : 'Pilih ukuran yang tersedia.'}
            />
          </div>

          <div className="order-7 col-span-2 flex flex-col gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={!chosen}
                aria-disabled={state !== 'idle' || undefined}
                onClick={add}
                className={`${BUTTON} ${BUTTON_STATE[state]}`}
              >
                {state === 'added' ? (
                  <>
                    <Icon name="check" size={20} />
                    Ada di keranjangmu
                  </>
                ) : state === 'busy' ? (
                  'Menambahkan…'
                ) : (
                  <>
                    <span className="lg:hidden">
                      Tambah set · <span className="tabular-nums">{formatIDR(p.priceIdr)}</span>
                    </span>
                    <span className="hidden lg:inline">Tambah set ke keranjang</span>
                  </>
                )}
              </button>
              <span className="hidden px-1.5 text-[22px] font-semibold tabular-nums lg:inline">{formatIDR(p.priceIdr)}</span>
            </div>
            {error && <InlineMessage tone="danger">{error}</InlineMessage>}
          </div>
        </div>
      </div>
    </section>
  )
}
