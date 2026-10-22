import { db, orders } from '@triplen/db'
import { inArray } from 'drizzle-orm'
import { loadLabelAssets, renderLabels, toLabelData } from '@/components/labels/label'
import { canPrintLabel } from '@/components/orders/status'
import { FULFILMENT_ROLES, requireStaff } from '@/lib/auth'

const MAX_LABELS = 50

const refuse = (message: string) => new Response(message, { status: 400, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })

/** GET /pesanan/label?n=TN-…&n=TN-…: one PDF, one 100 × 150 mm label per order, in the order given. */
export async function GET(request: Request) {
  await requireStaff(FULFILMENT_ROLES)
  const numbers = [...new Set(new URL(request.url).searchParams.getAll('n'))]
  if (numbers.length === 0) return refuse('Pilih minimal satu pesanan untuk dicetak labelnya.')
  if (numbers.length > MAX_LABELS) return refuse(`Maksimal ${MAX_LABELS} label sekali unduh. Kamu memilih ${numbers.length}.`)

  const rows = await db.query.orders.findMany({
    where: inArray(orders.number, numbers),
    with: { items: { columns: { productName: true, sku: true, size: true, quantity: true }, orderBy: (i, { asc }) => [asc(i.productName), asc(i.size)] } },
  })
  const byNumber = new Map(rows.map((o) => [o.number, o]))
  const refused = numbers.filter((n) => {
    const o = byNumber.get(n)
    return !o || !canPrintLabel(o)
  })
  if (refused.length) {
    return refuse(`Label belum bisa dicetak untuk ${refused.join(', ')}: pesanan belum dibayar, sudah batal, atau tidak ditemukan.`)
  }

  const pdf = await renderLabels(
    numbers.map((n) => toLabelData(byNumber.get(n)!)),
    await loadLabelAssets(),
  )
  const today = new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10) // WIB
  const filename = numbers.length === 1 ? `label-${numbers[0]}.pdf` : `label-${numbers.length}-pesanan-${today}.pdf`
  return new Response(Buffer.from(pdf), {
    headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${filename}"`, 'Cache-Control': 'no-store' },
  })
}
