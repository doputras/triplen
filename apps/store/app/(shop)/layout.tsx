import { SiteFooter } from '@/components/layout/SiteFooter'
import { SiteHeader } from '@/components/layout/SiteHeader'

// Solid header and footer around the inner store pages (collection, product, bag).
// Each page renders its own <main>.
export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader variant="solid" />
      {children}
      <SiteFooter />
    </>
  )
}
