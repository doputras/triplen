import Link from 'next/link'
import { Logo } from '@triplen/ui'
import { hasRole, FINANCE_ROLES, type Staff } from '@/lib/auth'
import { DevPill } from './DevPill'
import { NavLinks } from './NavLinks'
import { NavSearch } from './NavSearch'
import { NAV_GROUPS, type NavBadges } from './nav'
import { UserMenu } from './UserMenu'

/** The studio sidebar: brand, search, grouped links, connection status and the user menu. Items the role cannot open are left out. */
export function AdminNav({ staff, badges }: { staff: Staff; badges: NavBadges }) {
  const money = hasRole(staff.role, FINANCE_ROLES)
  const groups = NAV_GROUPS.map((g) => ({ ...g, items: g.items.filter((i) => money || !i.money) })).filter((g) => g.items.length)
  const midtransLive = process.env.MIDTRANS_IS_PRODUCTION === 'true'
  return (
    <div className="flex min-h-full flex-col gap-5 px-3.5 py-5">
      <Link href="/" className="flex items-center gap-2.5 rounded-sm px-2 no-underline focus-visible:outline-on-plum-deep">
        <Logo variant="mark" ink="gold" height={34} alt="" loading="eager" />
        <span>
          <span className="serif block text-lg leading-[22px] font-[450] text-on-plum-deep">TripleN</span>
          <span className="eyebrow block text-on-plum-deep/85">Studio</span>
        </span>
      </Link>
      <NavSearch />
      <nav aria-label="Admin">
        <NavLinks groups={groups} badges={badges} />
      </nav>
      <div className="mt-auto flex flex-col gap-2.5">
        {staff.dev && <DevPill className="self-start" />}
        <p className="m-0 flex items-center gap-2.5 rounded-sm bg-on-plum-deep/10 p-3 text-caption text-on-plum-deep/90">
          <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-success-soft" />
          {midtransLive ? 'Midtrans tersambung' : 'Midtrans memakai mode simulasi'}
        </p>
        <UserMenu staff={staff} placement="up" />
      </div>
    </div>
  )
}
