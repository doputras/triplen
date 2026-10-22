'use client'

import { useActionState, useState } from 'react'
import { Button, InlineMessage, SizePicker, TextField } from '@triplen/ui'
import { adjustStock } from '@/app/(studio)/produk/actions'
import { SelectField } from '../admin/SelectField'

export type AdjustReason = 'restock' | 'adjustment'

/** Receive stock (Terima barang) or correct it (Stok opname) for one size of one product. */
export function StockAdjustForm({ productId, defaultReason, defaultSize }: { productId: string; defaultReason: AdjustReason; defaultSize?: string }) {
  const [state, action, pending] = useActionState(adjustStock, null)
  const [reason, setReason] = useState<AdjustReason>(defaultReason)
  const restock = reason === 'restock'

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="productId" value={productId} />
      <SizePicker name="size" legend="Ukuran" defaultValue={defaultSize} />
      <SelectField
        label="Jenis"
        name="reason"
        value={reason}
        onChange={(e) => setReason(e.target.value as AdjustReason)}
        options={[
          { value: 'restock', label: 'Terima barang' },
          { value: 'adjustment', label: 'Stok opname (koreksi)' },
        ]}
      />
      <TextField
        key={reason}
        label={restock ? 'Jumlah diterima' : 'Selisih (+ atau −)'}
        name="quantity"
        type="number"
        inputMode={restock ? 'numeric' : undefined} // the numeric keypad on iOS has no minus key
        step={1}
        min={restock ? 1 : undefined}
        required
        hint={restock ? undefined : 'Isi minus untuk mengurangi, misalnya −2 untuk dua set rusak.'}
      />
      {restock && <TextField label="Harga pokok per unit (opsional)" name="unitCost" type="number" inputMode="numeric" step={1} min={0} hint="Harga pokok rata-rata ikut diperbarui." />}
      <TextField label="Catatan (opsional)" name="note" maxLength={200} autoComplete="off" />
      {state?.ok === false && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      {state?.ok === true && <InlineMessage tone="success">{state.message}</InlineMessage>}
      <Button type="submit" disabled={pending}>
        {pending ? 'Menyimpan…' : 'Simpan penyesuaian'}
      </Button>
    </form>
  )
}
