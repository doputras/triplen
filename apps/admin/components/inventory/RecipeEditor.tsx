'use client'

import { useState, useTransition } from 'react'
import { Button, InlineMessage } from '@triplen/ui'
import { saveRecipe, type PartState } from '@/app/(studio)/produk/set/actions'
import { SelectField } from '../admin/SelectField'
import { cx } from '../admin/cx'
import { KIND_LABEL } from './materials'
import type { SizeCode } from './stock'

type Material = { id: string; name: string; kind: keyof typeof KIND_LABEL; unit: 'm' | 'pcs'; active: boolean }
type Row = { materialId: string; quantities: Record<string, string> }

const CELL = 'min-h-11 w-20 rounded-sm border-[1.5px] border-line-strong bg-linen-raised px-2 text-right text-body text-ink hover:border-ink focus-visible:border-plum'

/**
 * The set's recipe: one row per material, one quantity per size the set offers (empty = that size does not use it),
 * one "kain utama" among the fabrics. Saving replaces the whole recipe, so what is shown is exactly what gets stored.
 */
export function RecipeEditor({
  productId,
  sizes,
  materials,
  initial,
}: {
  productId: string
  sizes: SizeCode[]
  materials: Material[]
  initial: { rows: Row[]; mainId: string | null }
}) {
  const [rows, setRows] = useState<Row[]>(initial.rows)
  const [mainId, setMainId] = useState(initial.mainId)
  const [state, setState] = useState<PartState>(null)
  const [pending, start] = useTransition()
  const byId = new Map(materials.map((m) => [m.id, m]))
  const addable = materials.filter((m) => m.active && !rows.some((r) => r.materialId === m.id))

  const edit = (next: () => void) => {
    setState(null)
    next()
  }
  const save = () => start(async () => setState(await saveRecipe(productId, { rows, mainId })))

  return (
    <div className="flex flex-col gap-4">
      {rows.length === 0 ? (
        <p className="m-0 text-body-sm text-ink-muted">Belum ada bahan di resep. Tambahkan kain, lalu isi berapa yang dipakai tiap ukuran.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="text-label text-ink-muted">
                <th scope="col" className="py-2 pr-3 font-semibold">Bahan</th>
                {sizes.map((s) => (
                  <th key={s} scope="col" className="px-1 py-2 text-right font-semibold">{s}</th>
                ))}
                <th scope="col" className="px-2 py-2 font-semibold">Kain utama</th>
                <th scope="col" className="py-2 font-semibold"><span className="sr-only">Hapus</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const m = byId.get(r.materialId)
                const name = m?.name ?? 'Bahan'
                return (
                  <tr key={r.materialId} className="border-t border-line align-middle">
                    <th scope="row" className="py-2 pr-3 font-semibold">
                      {name}
                      <span className="block text-body-sm font-normal text-ink-muted">
                        {m ? KIND_LABEL[m.kind] : ''} · {m?.unit ?? ''}
                        {m && !m.active ? ' · nonaktif' : ''}
                      </span>
                    </th>
                    {sizes.map((s) => (
                      <td key={s} className="px-1 py-2 text-right">
                        <input
                          type="text"
                          inputMode="decimal"
                          autoComplete="off"
                          maxLength={10}
                          aria-label={`${name}, ukuran ${s} (${m?.unit ?? ''})`}
                          value={r.quantities[s] ?? ''}
                          onChange={(e) =>
                            edit(() => setRows((all) => all.map((x) => (x.materialId === r.materialId ? { ...x, quantities: { ...x.quantities, [s]: e.target.value } } : x))))
                          }
                          className={CELL}
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2">
                      <label className={cx('flex min-h-11 min-w-11 items-center justify-center', m?.kind === 'fabric' ? 'cursor-pointer' : 'cursor-not-allowed opacity-40')}>
                        <input
                          type="radio"
                          name="kain-utama"
                          className="size-5 accent-plum"
                          checked={mainId === r.materialId}
                          disabled={m?.kind !== 'fabric'}
                          onChange={() => edit(() => setMainId(r.materialId))}
                          aria-label={`Jadikan ${name} kain utama`}
                        />
                      </label>
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() =>
                          edit(() => {
                            setRows((all) => all.filter((x) => x.materialId !== r.materialId))
                            if (mainId === r.materialId) setMainId(null)
                          })
                        }
                        aria-label={`Hapus ${name} dari resep`}
                        className="inline-flex min-h-11 items-center rounded-sm px-3 text-body-sm font-semibold text-danger hover:bg-linen focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-plum"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <SelectField
        label="Tambah bahan"
        value=""
        onChange={(e) => e.target.value && edit(() => setRows((all) => [...all, { materialId: e.target.value, quantities: {} }]))}
        options={[{ value: '', label: addable.length ? 'Pilih bahan…' : 'Semua bahan aktif sudah di resep' }, ...addable.map((m) => ({ value: m.id, label: `${m.name} (${KIND_LABEL[m.kind]}, ${m.unit})` }))]}
        hint="Kosongkan kolom ukuran yang tidak memakai bahan itu. Jumlah boleh pakai koma, misalnya 2,4. Hanya kain yang bisa jadi kain utama: swatch-nya tampil di toko."
        className="max-w-md"
      />
      {state?.ok === false && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      {state?.ok === true && <InlineMessage tone="success">{state.message}</InlineMessage>}
      <Button type="button" onClick={save} disabled={pending} className="self-start">
        {pending ? 'Menyimpan…' : 'Simpan resep'}
      </Button>
    </div>
  )
}
