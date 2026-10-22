'use client'

import { useState } from 'react'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { cx } from '@/components/admin/cx'
import { DataTable } from '@/components/admin/DataTable'
import { StatusPill, type PillTone } from '@/components/admin/StatusPill'

/** One campaign row, already formatted by the page (this file only owns the pause / resume state). */
export interface CampaignRow {
  id: string
  name: string
  goal: string
  paused: boolean
  budget: string
  spend: string
  result: string
  costPerResult: string
  roas: string
  roasTone: PillTone
}

const PauseGlyph = () => (
  <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden="true">
    <path d="M9 6v12M15 6v12" />
  </svg>
)

/**
 * Campaign table with a pause / resume switch per row.
 * ponytail: the switch changes local state only (it resets on reload). The real call is the Meta Marketing API,
 * POST /{campaign-id} with status=PAUSED or ACTIVE, using the ads_management token; revert the switch if Meta refuses.
 */
export function CampaignTable({ rows }: { rows: CampaignRow[] }) {
  const [paused, setPaused] = useState(() => new Set(rows.filter((r) => r.paused).map((r) => r.id)))
  const toggle = (id: string) =>
    setPaused((prev) => {
      const next = new Set(prev)
      if (!next.delete(id)) next.add(id)
      return next
    })

  return (
    <DataTable caption="Kampanye Meta Ads" minWidth={920}>
      <thead>
        <tr>
          <th scope="col">Kampanye</th>
          <th scope="col">Status</th>
          <th scope="col" className="text-right">
            Budget/hari
          </th>
          <th scope="col" className="text-right">
            Biaya
          </th>
          <th scope="col" className="text-right">
            Hasil
          </th>
          <th scope="col" className="text-right">
            Biaya/hasil
          </th>
          <th scope="col" className="text-right">
            ROAS
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => {
          const on = !paused.has(r.id)
          return (
            <tr key={r.id}>
              <td>
                <div className="text-label font-semibold">{r.name}</div>
                <div className="text-ink-muted">{r.goal}</div>
              </td>
              <td>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${on ? 'Jeda' : 'Lanjutkan'} ${r.name}`}
                  onClick={() => toggle(r.id)}
                  className={cx(
                    "relative flex h-8 items-center gap-2 rounded-full border-0 pr-2.5 pl-1 text-caption font-semibold transition-colors duration-200 ease-calm after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']",
                    on ? 'bg-success-soft text-success' : 'bg-oat text-ink-muted',
                  )}
                >
                  <span
                    className={cx(
                      'flex size-6 items-center justify-center rounded-full',
                      on ? 'bg-success text-on-plum' : 'bg-linen-raised text-ink-muted inset-ring-[1.5px] inset-ring-line-strong',
                    )}
                  >
                    {on ? <AdminIcon name="check" size={12} strokeWidth={2.4} /> : <PauseGlyph />}
                  </span>
                  {on ? 'Aktif' : 'Dijeda'}
                </button>
              </td>
              <td className="text-right">{r.budget}</td>
              <td className="text-right">{r.spend}</td>
              <td className="text-right">{r.result}</td>
              <td className="text-right">{r.costPerResult}</td>
              <td className="text-right">
                <StatusPill tone={r.roasTone}>{r.roas}</StatusPill>
              </td>
            </tr>
          )
        })}
      </tbody>
    </DataTable>
  )
}
