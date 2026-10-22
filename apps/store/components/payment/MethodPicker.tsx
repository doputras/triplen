'use client'

import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { PaymentMethod } from '@triplen/db'
import { BANKS, GROUPS, PAYLATER, WALLETS, WALLET_NOTE, groupOf, type Group } from './methods'
import { windowLabel } from './format'

type Props = {
  value: PaymentMethod
  onChange: (method: PaymentMethod) => void
  /** Minutes the customer has to pay with each method, from the server (so the copy matches the real window). */
  windows: Record<string, number>
  /** One column of rows with the choices inside the selected row, at every width. */
  compact?: boolean
}

const CHIP = 'flex min-h-11 items-center justify-center rounded-sm px-2 text-body-sm font-bold tracking-[.02em] transition-colors duration-200 ease-calm md:min-h-12'
const chip = (on: boolean) => `${CHIP} ${on ? 'bg-plum text-on-plum' : 'bg-linen-raised text-ink shadow-[inset_0_0_0_1.5px_var(--color-line-strong)] hover:bg-oat'}`

/** The five method groups as a radiogroup, with bank / wallet / provider choices for the group that is open. */
export function MethodPicker({ value, onChange, windows, compact }: Props) {
  const name = useId()
  const group = groupOf(value)
  // Remembers the last bank / wallet / provider so re-opening a group restores it.
  const [last, setLast] = useState<Record<string, PaymentMethod>>({ va: 'va_bca', wallet: 'gopay', later: 'kredivo' })

  function pick(method: PaymentMethod) {
    setLast((l) => ({ ...l, [groupOf(method)]: method }))
    onChange(method)
  }
  function pickGroup(g: Group) {
    pick(g === 'qris' || g === 'card' ? g : (last[g] ?? value))
  }
  function onKey(e: KeyboardEvent, i: number) {
    const step = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = GROUPS[(i + step + GROUPS.length) % GROUPS.length]
    pickGroup(next.id)
    document.getElementById(`${name}-${next.id}`)?.focus()
  }

  const limit = windowLabel(windows[value] ?? 0)

  function choices(items: { id: PaymentMethod; name: string }[], cols: string) {
    return (
      <div className={`grid gap-2 ${cols}`}>
        {items.map((c) => (
          <button key={c.id} type="button" aria-pressed={value === c.id} onClick={() => pick(c.id)} className={chip(value === c.id)}>
            {c.name}
          </button>
        ))}
      </div>
    )
  }

  function detail(g: Group, wide: boolean): ReactNode {
    const note = 'm-0 text-body-sm text-ink-muted'
    switch (g) {
      case 'qris':
        return wide ? (
          <div className="flex flex-col gap-2.5">
            <p className="m-0 text-[17px] font-semibold">Scan dengan ponselmu</p>
            <p className={note}>
              Kode QR dibuat setelah kamu menekan tombol bayar, lalu tampil besar di halaman berikutnya. Buka m-banking atau e-wallet apa pun, pilih Scan, dan halaman
              itu berpindah sendiri saat pembayaran diterima.
            </p>
            <span className="inline-flex items-center gap-2 self-start rounded-full bg-gold-soft px-3 py-1 text-body-sm font-semibold text-gold-ink">
              <span aria-hidden="true" className="size-2 rounded-full bg-gold-ink" />
              Berlaku {windowLabel(windows.qris ?? 0)} setelah kode dibuat
            </span>
          </div>
        ) : null
      case 'va':
        return (
          <div className="flex flex-col gap-3">
            <p className="m-0 text-body-sm font-semibold">Pilih bank</p>
            {choices(BANKS, wide ? 'grid-cols-6' : 'grid-cols-3')}
            <p className={note}>
              {value === 'va_mandiri' ? 'Kode bayar Mandiri' : `Nomor VA ${BANKS.find((b) => b.id === value)?.name ?? ''}`} muncul setelah kamu menekan tombol bayar. Berlaku {limit}, terverifikasi
              otomatis.
            </p>
          </div>
        )
      case 'wallet':
        return (
          <div className="flex flex-col gap-3">
            {choices(WALLETS, wide ? 'grid-cols-4' : 'grid-cols-2')}
            <p className={note}>{WALLET_NOTE[value]}</p>
          </div>
        )
      case 'card':
        return (
          <p className={note}>
            Kamu melanjutkan di halaman aman Midtrans untuk mengisi data kartu. Bank penerbit akan meminta kode OTP (3D Secure) setelah itu. TripleN tidak menyimpan data kartumu.
          </p>
        )
      case 'later':
        return (
          <div className="flex flex-col gap-3">
            {choices(PAYLATER, 'grid-cols-2')}
            <p className={note}>Tenor dan cicilan kamu pilih di halaman {PAYLATER.find((p) => p.id === value)?.name}. Bunga dan biaya mengikuti ketentuan Kredivo atau Akulaku.</p>
          </div>
        )
    }
  }

  return (
    <>
      <div role="radiogroup" aria-label="Metode pembayaran" className={compact ? 'flex flex-col gap-2.5' : 'flex flex-col gap-2.5 md:grid md:grid-cols-2'}>
        {GROUPS.map((g, i) => {
          const on = g.id === group
          const inline = detail(g.id, false)
          return (
            <div key={g.id} className={`rounded-md bg-linen-raised ${on ? 'shadow-[inset_0_0_0_2px_var(--color-plum)]' : 'shadow-[inset_0_0_0_1px_var(--color-line)]'}`}>
              <button
                id={`${name}-${g.id}`}
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                onClick={() => pickGroup(g.id)}
                onKeyDown={(e) => onKey(e, i)}
                className="flex w-full items-center gap-3.5 rounded-md p-4 text-left text-ink md:px-[18px]"
              >
                <span aria-hidden="true" className={`size-5 shrink-0 rounded-full ${on ? 'shadow-[inset_0_0_0_6px_var(--color-plum)]' : 'shadow-[inset_0_0_0_1.5px_var(--color-line-strong)]'}`} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 text-body font-semibold">
                    {g.name}
                    {g.tag && <span className="rounded-xs bg-success-soft px-1.5 text-caption font-semibold text-success">{g.tag}</span>}
                  </span>
                  <span className={`block text-body-sm text-ink-muted ${compact ? '' : 'md:hidden'}`}>{g.desc}</span>
                  {!compact && <span className="hidden text-body-sm text-ink-muted md:block">{g.descWide}</span>}
                </span>
                {!compact && (
                  <span aria-hidden="true" className="flex gap-1 md:hidden">
                    {g.marks.map((m) => (
                      <span key={m} className="rounded-xs bg-oat px-[5px] py-[3px] text-[10px] leading-[14px] font-bold tracking-[.02em] text-ink">
                        {m}
                      </span>
                    ))}
                  </span>
                )}
              </button>
              {on && inline && <div className={`px-4 pb-4 pl-[50px] ${compact ? '' : 'md:hidden'}`}>{inline}</div>}
            </div>
          )
        })}
      </div>
      {!compact && (
        <div className="mt-4 hidden rounded-md bg-linen-raised p-6 shadow-[inset_0_0_0_1px_var(--color-line)] md:block">{detail(group, true)}</div>
      )}
    </>
  )
}
