import Link from 'next/link'
import { Avatar } from '@/components/admin/Avatar'
import { cx } from '@/components/admin/cx'
import { DataTable } from '@/components/admin/DataTable'
import { formatIDRShort } from '@/components/admin/format'
import { StatusPill } from '@/components/admin/StatusPill'
import { SEGMENT_AVATAR, SEGMENT_PILL, type CustomerView } from './segments'

/** The customer table: each row is a link that selects the customer (the profile reads it from the URL). */
export function CustomerList({ customers, selectedId, hrefFor }: { customers: CustomerView[]; selectedId?: string; hrefFor: (id: string) => string }) {
  return (
    <DataTable caption="Daftar pelanggan">
      <thead>
        <tr>
          <th scope="col">Pelanggan</th>
          <th scope="col">Segmen</th>
          <th scope="col" className="text-right">
            Pesanan
          </th>
          <th scope="col" className="text-right">
            LTV
          </th>
          <th scope="col">Terakhir beli</th>
        </tr>
      </thead>
      <tbody>
        {customers.map((c) => {
          const selected = c.id === selectedId
          return (
            <tr key={c.id} className={cx('transition-colors duration-200 ease-calm hover:bg-plum-soft', selected && 'bg-plum-soft')}>
              <td className="p-0!">
                <Link href={hrefFor(c.id)} aria-current={selected ? 'true' : undefined} className="flex items-center gap-2.5 px-4 py-2.5 text-ink no-underline">
                  <Avatar name={c.name} tone={SEGMENT_AVATAR[c.segment]} size={32} />
                  <span>
                    <span className="block text-label font-semibold">{c.name}</span>
                    <span className="block text-ink-muted">{c.city}</span>
                  </span>
                </Link>
              </td>
              <td>
                <StatusPill tone={SEGMENT_PILL[c.segment]}>{c.segment}</StatusPill>
              </td>
              <td className="text-right">{c.orders}</td>
              <td className="text-right font-semibold">{formatIDRShort(c.ltvIdr, 2)}</td>
              <td className="text-ink-muted">{c.last}</td>
            </tr>
          )
        })}
      </tbody>
    </DataTable>
  )
}
