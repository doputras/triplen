import type { ReactNode } from 'react'
import { FINANCE_ROLES, hasRole, requireStaff } from '@/lib/auth'
import { AdminNav } from '@/components/shell/AdminNav'
import { BottomTabs } from '@/components/shell/BottomTabs'
import { MobileMenu } from '@/components/shell/MobileMenu'
import { TopBar } from '@/components/shell/TopBar'
import { navBadges } from './data'

/**
 * The studio shell: sidebar on desktop; top bar, drawer menu and bottom tabs under 860px.
 * Pages render a <PageHeader> first and export `metadata = { title }`; the active nav item comes from the URL.
 */
export default async function StudioLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff()
  const badges = await navBadges()
  const nav = <AdminNav staff={staff} badges={badges} />

  return (
    <div className="flex min-h-screen bg-linen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-sm focus:bg-linen-raised focus:px-3 focus:py-2 focus:text-body-sm focus:font-semibold"
      >
        Lewati ke konten
      </a>
      <aside className="sticky top-0 hidden h-screen w-[248px] shrink-0 overflow-y-auto bg-plum-deep text-on-plum-deep min-[860px]:block">{nav}</aside>
      <MobileMenu>{nav}</MobileMenu>
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar staff={staff} />
        <main id="main" className="min-w-0 flex-1 max-[860px]:pb-28">
          <div className="mx-auto flex max-w-[1240px] flex-col gap-5 px-4 pt-7 pb-12 min-[860px]:px-[clamp(24px,3vw,36px)]">{children}</div>
        </main>
      </div>
      <BottomTabs showMoney={hasRole(staff.role, FINANCE_ROLES)} />
    </div>
  )
}
