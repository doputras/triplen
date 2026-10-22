'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useOptimistic, useState, useTransition } from 'react'
import type { CartLine } from '@triplen/db'
import { Button, QuantityStepper, formatIDR } from '@triplen/ui'
import { removeBagLine, updateBagLine, type BagResult } from '@/app/actions/bag'

export function BagLine({ line }: { line: CartLine }) {
  const { product, variant } = line
  const href = `/set/${product.slug}`
  const [pending, start] = useTransition()
  const [quantity, setQuantity] = useOptimistic(line.quantity)
  const [error, setError] = useState<string | null>(null)

  function run(action: () => Promise<BagResult>, optimisticQuantity?: number) {
    setError(null)
    start(async () => {
      if (optimisticQuantity !== undefined) setQuantity(optimisticQuantity)
      const r = await action()
      if (!r.ok) setError(r.message)
    })
  }

  const stockNote =
    line.quantity > line.maxQuantity ? (line.maxQuantity === 0 ? 'Ukuran ini sedang habis.' : `Stok ukuran ini tinggal ${line.maxQuantity}.`) : null

  return (
    <li aria-busy={pending} className={`flex gap-3.5 border-b border-line py-[18px] transition-opacity duration-200 ease-calm ${pending ? 'opacity-60' : ''}`}>
      <Link href={href} tabIndex={-1} aria-hidden="true" className="relative block h-[115px] w-[92px] shrink-0 overflow-hidden rounded-sm bg-oat sm:h-[140px] sm:w-28">
        {product.images[0] && <Image src={product.images[0]} alt="" fill sizes="112px" className="object-cover" style={{ objectPosition: '50% 10%' }} />}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link href={href} className="serif text-product-name font-[450] text-ink no-underline hover:underline">
              {product.name}
            </Link>
            <p className="m-0 text-body-sm text-ink-muted">{product.inside}</p>
            <p className="m-0 text-body-sm text-ink-muted tabular-nums">
              Ukuran {variant.size} · {formatIDR(product.priceIdr)}
            </p>
          </div>
          <Button
            variant="quiet"
            icon="close"
            aria-label={`Hapus ${product.name} dari keranjang`}
            disabled={pending}
            onClick={() => run(() => removeBagLine(line.id))}
            className="-mt-2 -mr-2.5 shrink-0"
          />
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <QuantityStepper
            label={`Jumlah ${product.name}`}
            value={quantity}
            min={1}
            max={Math.max(1, line.maxQuantity)}
            onChange={(n) => run(() => updateBagLine(line.id, n), n)}
          />
          <span className="text-price font-semibold text-ink tabular-nums">{formatIDR(line.lineTotalIdr)}</span>
        </div>
        {(stockNote ?? error) && <p className="m-0 text-body-sm text-danger">{stockNote ?? error}</p>}
      </div>
    </li>
  )
}
