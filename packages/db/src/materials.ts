import { eq } from 'drizzle-orm'
import { db } from './client'
import { materialMovements, materials, partners, productionOrders } from './schema'

export type MaterialErrorCode =
  | 'invalid_quantity' // not a number with at most 2 decimals, or not above 0 where it must be
  | 'zero_adjustment' // a stock count that changes nothing
  | 'invalid_price' // not a whole Rupiah amount of 0 or more
  | 'material_not_found'
  | 'supplier_invalid' // not a supplier, or deactivated (the material's own supplier stays allowed)
  | 'order_not_found'
  | 'order_closed' // the production order is done or cancelled
  | 'insufficient_stock' // would take on hand below 0; `onHand` carries what is there

export class MaterialError extends Error {
  constructor(
    public code: MaterialErrorCode,
    public onHand?: number,
  ) {
    super(onHand === undefined ? code : `${code}: ${onHand} on hand`)
  }
}

/** One stock change on a material. Quantities are in the material's unit; Rupiah are whole numbers. */
export type MaterialMove =
  | { kind: 'purchase'; materialId: string; quantity: number; supplierId: string; unitPriceIdr: number; note?: string | null }
  | { kind: 'production'; materialId: string; quantity: number; productionOrderId: string; note?: string | null }
  | { kind: 'adjustment'; materialId: string; difference: number; note?: string | null }

export type MaterialMoveResult = { onHand: number; unitCostIdr: number }

const MAX_HUNDREDTHS = 100_000_000 // 1.000.000,00 in one movement: keeps onHand × cost far inside Number's exact integers
const MAX_PRICE_IDR = 10_000_000

/** A quantity as whole hundredths (the column has two decimals), or null if it has more decimals or is out of range. Adding hundredths cannot drift like floats. */
function hundredths(n: number): number | null {
  const h = Math.round(n * 100)
  return Number.isFinite(n) && Math.abs(n * 100 - h) < 1e-6 && Math.abs(h) <= MAX_HUNDREDTHS ? h : null
}

/**
 * Records one movement and the new on hand in a single transaction, under a row lock on the material (the same shape as
 * the product stock adjustment), so on hand can never go below 0. Failures are thrown as MaterialError.
 *  - purchase: on hand + quantity; unitCostIdr becomes the weighted average, and the movement keeps the price paid.
 *  - production: on hand - quantity, linked to an open production order and that order's tailor; refused above on hand.
 *  - adjustment: on hand + difference (negative allowed, never 0); refused below 0.
 */
export async function moveMaterial(move: MaterialMove): Promise<MaterialMoveResult> {
  const adjusting = move.kind === 'adjustment'
  const h = hundredths(adjusting ? move.difference : move.quantity)
  if (h === null || (!adjusting && h <= 0)) throw new MaterialError('invalid_quantity')
  if (h === 0) throw new MaterialError('zero_adjustment')
  if (move.kind === 'purchase' && !(Number.isInteger(move.unitPriceIdr) && move.unitPriceIdr >= 0 && move.unitPriceIdr <= MAX_PRICE_IDR)) throw new MaterialError('invalid_price')

  return db.transaction(async (tx) => {
    const [m] = await tx.select().from(materials).where(eq(materials.id, move.materialId)).for('update')
    if (!m) throw new MaterialError('material_not_found')
    const onHand = Math.round(m.onHand * 100)
    let delta = h
    let cost = m.unitCostIdr // the average after this movement
    let movementCost = m.unitCostIdr // what the ledger row records
    let partnerId: string | null = null
    let productionOrderId: string | null = null

    if (move.kind === 'purchase') {
      const [s] = await tx.select({ kind: partners.kind, active: partners.active }).from(partners).where(eq(partners.id, move.supplierId))
      if (s?.kind !== 'supplier' || (!s.active && move.supplierId !== m.supplierId)) throw new MaterialError('supplier_invalid')
      partnerId = move.supplierId
      movementCost = move.unitPriceIdr
      cost = Math.round((onHand * m.unitCostIdr + h * move.unitPriceIdr) / (onHand + h)) // onHand 0 gives the price itself
    } else if (move.kind === 'production') {
      // A share lock: the order cannot be cancelled or finished between this check and our commit.
      const [po] = await tx
        .select({ id: productionOrders.id, stage: productionOrders.stage, tailorId: productionOrders.tailorId })
        .from(productionOrders)
        .where(eq(productionOrders.id, move.productionOrderId))
        .for('share')
      if (!po) throw new MaterialError('order_not_found')
      if (po.stage === 'done' || po.stage === 'cancelled') throw new MaterialError('order_closed')
      partnerId = po.tailorId // the tailor comes from the order, never from the caller
      productionOrderId = po.id
      delta = -h
    }

    if (onHand + delta < 0) throw new MaterialError('insufficient_stock', m.onHand)
    const next = (onHand + delta) / 100
    await tx.update(materials).set({ onHand: next, unitCostIdr: cost }).where(eq(materials.id, m.id))
    await tx.insert(materialMovements).values({ materialId: m.id, delta: delta / 100, reason: move.kind, unitCostIdr: movementCost, partnerId, productionOrderId, note: move.note?.trim() || null })
    return { onHand: next, unitCostIdr: cost }
  })
}
