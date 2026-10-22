'use client'

import { useActionState, useEffect, useRef } from 'react'
import { Button, InlineMessage, TextField } from '@triplen/ui'
import { savePartner, type PartnerValues } from '@/app/(studio)/produk/mitra/actions'
import { SelectField } from '../admin/SelectField'

const EMPTY: PartnerValues = { kind: 'tailor', name: '', contactName: '', whatsapp: '', area: '', note: '' }

/** Add a tailor or supplier (no `partner`), or edit one. A partner's kind is chosen once, when it is added. */
export function PartnerForm({ partner }: { partner?: { id: string; values: PartnerValues } }) {
  const [state, action, pending] = useActionState(savePartner, null)
  const form = useRef<HTMLFormElement>(null)
  // After a refused save the form shows what was typed, not what was stored.
  const v = state?.ok === false ? state.values : (partner?.values ?? EMPTY)
  const err = (field: Exclude<keyof PartnerValues, 'kind'>) => (state?.ok === false && state.field === field ? state.error : undefined)

  // Move focus to the field the message is about.
  useEffect(() => {
    if (state?.ok !== false || !state.field) return
    ;(form.current?.elements.namedItem(state.field) as HTMLElement | null)?.focus()
  }, [state])

  return (
    <form ref={form} action={action} className="flex max-w-xl flex-col gap-4">
      {partner ? (
        <>
          <input type="hidden" name="id" value={partner.id} />
          <input type="hidden" name="kind" value={partner.values.kind} />
        </>
      ) : (
        <SelectField
          key={v.kind} // React does not move a <select>'s default after the first render; a new key restores what was chosen
          label="Jenis"
          name="kind"
          defaultValue={v.kind}
          options={[
            { value: 'tailor', label: 'Penjahit' },
            { value: 'supplier', label: 'Pemasok bahan' },
          ]}
        />
      )}
      <TextField label="Nama" name="name" defaultValue={v.name} error={err('name')} required maxLength={80} autoComplete="off" />
      <TextField label="Nama kontak (opsional)" name="contactName" defaultValue={v.contactName} error={err('contactName')} maxLength={80} autoComplete="off" />
      <TextField
        label="WhatsApp (opsional)"
        name="whatsapp"
        type="tel"
        inputMode="tel"
        defaultValue={v.whatsapp}
        error={err('whatsapp')}
        hint="Nomor HP, misalnya 0812 3456 7890. Dipakai untuk tombol WhatsApp di daftar."
        maxLength={30}
        autoComplete="off"
      />
      <TextField label="Area (opsional)" name="area" defaultValue={v.area} error={err('area')} maxLength={80} autoComplete="off" hint="Misalnya Cigondewah atau Pasar Baru." />
      <TextField label="Catatan (opsional)" name="note" defaultValue={v.note} error={err('note')} maxLength={300} autoComplete="off" />
      {state?.ok === false && !state.field && <InlineMessage tone="danger">{state.error}</InlineMessage>}
      {state?.ok === true && <InlineMessage tone="success">{state.message}</InlineMessage>}
      <Button type="submit" disabled={pending} className="self-start">
        {pending ? 'Menyimpan…' : partner ? 'Simpan perubahan' : 'Tambah mitra'}
      </Button>
    </form>
  )
}
