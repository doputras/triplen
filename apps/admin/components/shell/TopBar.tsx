import { Logo } from '@triplen/ui'
import type { Staff } from '@/lib/auth'
import { AdminIcon } from '../admin/AdminIcon'
import { DevPill } from './DevPill'
import { MenuTrigger } from './MobileMenu'
import { UserMenu } from './UserMenu'

/** The bar under 860px: menu button, brand, the dev pill when relevant, and the user menu. Hidden on desktop (the sidebar takes over). */
export function TopBar({ staff }: { staff: Staff }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 bg-plum-deep px-3 text-on-plum-deep min-[860px]:hidden">
      <MenuTrigger label="Buka menu" className="flex size-11 items-center justify-center rounded-sm text-on-plum-deep hover:bg-on-plum-deep/10 focus-visible:outline-on-plum-deep">
        <AdminIcon name="menu" size={22} />
      </MenuTrigger>
      <div className="flex min-w-0 items-center gap-2.5">
        <Logo variant="mark" ink="gold" height={28} alt="" loading="eager" />
        <span className="serif text-[17px] font-[450]">Studio</span>
        {staff.dev && <DevPill className="hidden min-[400px]:inline" />}
      </div>
      <UserMenu staff={staff} placement="down" />
    </header>
  )
}
