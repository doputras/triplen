import { signOut } from '@/app/auth/actions'
import type { Staff, StaffRole } from '@/lib/auth'
import { AdminIcon } from '../admin/AdminIcon'
import { Avatar } from '../admin/Avatar'
import { cx } from '../admin/cx'

export const ROLE_LABEL: Record<StaffRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  marketing: 'Marketing',
  sales: 'Sales',
  support: 'Layanan pelanggan',
  fulfillment: 'Gudang',
  finance: 'Keuangan',
  accountant: 'Akuntan',
}

/**
 * Who is signed in, with the email and "Keluar" in a small panel. Native <details>, no client JS.
 * placement "up": the sidebar's full row (avatar, name, role) with the panel opening upward.
 * placement "down": the top bar's avatar button with the panel opening downward.
 */
export function UserMenu({ staff, placement }: { staff: Staff; placement: 'up' | 'down' }) {
  const up = placement === 'up'
  return (
    <details className="group relative">
      <summary
        aria-label={up ? undefined : `Akun ${staff.name}`}
        className="flex min-h-11 cursor-pointer list-none items-center gap-2.5 rounded-sm px-2 py-1 text-on-plum-deep hover:bg-on-plum-deep/10 focus-visible:outline-on-plum-deep [&::-webkit-details-marker]:hidden"
      >
        <Avatar name={staff.name} />
        {up && (
          <span className="min-w-0 flex-1 text-left">
            <span className="block truncate text-body-sm font-semibold">{staff.name}</span>
            <span className="block text-caption text-on-plum-deep/80">{ROLE_LABEL[staff.role]}</span>
          </span>
        )}
        <AdminIcon name="chevron-down" size={16} className="transition-transform duration-200 ease-calm group-open:rotate-180" />
      </summary>
      <div className={cx('absolute z-40 rounded-md border border-line bg-linen-raised p-2 text-ink shadow-float', up ? 'right-0 bottom-full left-0 mb-2' : 'top-full right-0 mt-2 w-64')}>
        <div className="px-2 py-1.5">
          <div className="truncate text-body-sm font-semibold">{staff.name}</div>
          <div className="truncate text-caption text-ink-muted">{staff.email}</div>
          <div className="text-caption text-ink-muted">{ROLE_LABEL[staff.role]}</div>
        </div>
        {staff.dev ? (
          <p className="m-0 border-t border-line px-2 pt-2 text-caption text-ink-muted">Mode pengembangan: masuk otomatis sebagai pemilik lokal. Tidak ada sesi untuk diakhiri.</p>
        ) : (
          <form action={signOut} className="border-t border-line pt-1">
            <button type="submit" className="flex min-h-11 w-full items-center gap-2 rounded-sm px-2 text-body-sm font-semibold text-ink hover:bg-oat">
              <AdminIcon name="logout" />
              Keluar
            </button>
          </form>
        )}
      </div>
    </details>
  )
}
