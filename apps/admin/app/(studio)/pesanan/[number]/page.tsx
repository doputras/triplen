import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AdminIcon } from '@/components/admin/AdminIcon'
import { Panel } from '@/components/admin/Panel'
import { StatusPill } from '@/components/admin/StatusPill'
import { CustomerPanel, ItemsPanel, PaymentsPanel, ShippingPanel } from '@/components/orders/OrderPanels'
import { OrderActions } from '@/components/orders/OrderActions'
import { CHANNEL_LABEL, canPrintLabel, isManual, needsReview, STATUS_PILL } from '@/components/orders/status'
import { PageHeader } from '@/components/shell/PageHeader'
import { CUSTOMER_LINK_ROLES, FULFILMENT_ROLES, hasRole, requireStaff } from '@/lib/auth'
import { STORE_URL } from '@/lib/store-url'
import { getOrder } from '../data'

type Props = { params: Promise<{ number: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Pesanan ${(await params).number}` }
}

export default async function OrderDetailPage({ params }: Props) {
  const staff = await requireStaff()
  const order = await getOrder((await params).number)
  if (!order) notFound()
  const pill = STATUS_PILL[order.status]
  const customerLink = hasRole(staff.role, CUSTOMER_LINK_ROLES) && !isManual(order) ? `${STORE_URL}/pesanan/${order.number}?t=${encodeURIComponent(order.accessToken)}` : null

  return (
    <>
      <Link href="/pesanan" className="inline-flex min-h-11 items-center gap-1.5 self-start text-body-sm font-semibold">
        <AdminIcon name="arrow-left" size={16} />
        Semua pesanan
      </Link>
      <PageHeader
        eyebrow="Pesanan"
        title={order.number}
        actions={
          <div className="flex flex-wrap gap-1.5">
            <StatusPill tone={pill.tone} icon={pill.icon}>
              {pill.label}
            </StatusPill>
            <StatusPill tone="neutral">{CHANNEL_LABEL[order.channel]}</StatusPill>
            {needsReview(order.payments) && (
              <StatusPill tone="danger" icon="alert">
                Perlu dicek
              </StatusPill>
            )}
          </div>
        }
      />
      <div className="grid grid-cols-1 items-start gap-4 min-[1001px]:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <ItemsPanel order={order} />
          <PaymentsPanel order={order} />
        </div>
        <div className="flex flex-col gap-4">
          <Panel title="Langkah berikutnya">
            <OrderActions number={order.number} status={order.status} channel={order.channel} canAct={hasRole(staff.role, FULFILMENT_ROLES)} />
            {hasRole(staff.role, FULFILMENT_ROLES) && canPrintLabel(order) && (
              // A plain link, not next/link: no prefetch rendering PDFs, and the browser downloads the attachment.
              <a href={`/pesanan/label?n=${encodeURIComponent(order.number)}`} download className="mt-2 inline-flex min-h-11 items-center gap-2 text-body-sm font-semibold">
                <AdminIcon name="download" size={18} />
                Unduh label pengiriman
              </a>
            )}
          </Panel>
          <CustomerPanel order={order} customerLink={customerLink} />
          <ShippingPanel order={order} />
        </div>
      </div>
    </>
  )
}
