'use client'

import { useState, useTransition, type FormEvent } from 'react'
import type { CartView } from '@triplen/db'
import { Button, Icon, TextField, formatIDR } from '@triplen/ui'
import { applyBagVoucher, removeBagVoucher } from '@/app/actions/bag'
import { voucherMessage } from '@/lib/voucher-copy'

export function VoucherField({ voucher }: { voucher: CartView['voucher'] }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function apply(e: FormEvent) {
    e.preventDefault()
    if (!code.trim()) return setError('Tulis kodenya dulu.')
    setError(null)
    start(async () => {
      const r = await applyBagVoucher(code)
      if (r.ok) setCode('')
      else setError(r.message)
    })
  }

  function remove() {
    setError(null)
    start(async () => {
      const r = await removeBagVoucher()
      if (!r.ok) setError(r.message)
    })
  }

  if (voucher) {
    const problem = voucher.problem
    return (
      <div className="flex flex-col gap-2">
        <div className={`flex items-center justify-between gap-3 rounded-sm py-1 pr-1 pl-4 ${problem ? 'bg-danger-soft text-danger' : 'bg-success-soft text-success'}`}>
          <p role="status" className="m-0 flex items-center gap-2 text-label font-semibold">
            <Icon name={problem ? 'info' : 'check'} size={18} />
            <span>
              Kode {voucher.code} {problem ? 'belum berlaku' : `terpasang · hemat ${formatIDR(voucher.discountIdr)}`}
            </span>
          </p>
          <Button variant="quiet" size="sm" disabled={pending} aria-label={`Lepas kode ${voucher.code}`} onClick={remove}>
            Lepas
          </Button>
        </div>
        {problem && <p className="m-0 text-body-sm text-danger">{voucherMessage(problem, voucher.minSubtotalIdr, true)}</p>}
        {error && <p className="m-0 text-body-sm text-danger">{error}</p>}
      </div>
    )
  }

  return (
    <form onSubmit={apply} noValidate>
      <TextField
        label="Kode voucher"
        name="code"
        value={code}
        placeholder="Contoh: TIDURPULAS"
        maxLength={40}
        autoComplete="off"
        autoCapitalize="characters"
        error={error ?? undefined}
        onChange={(e) => {
          setCode(e.target.value)
          setError(null)
        }}
        action={
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? 'Memeriksa…' : 'Pakai'}
          </Button>
        }
      />
    </form>
  )
}
