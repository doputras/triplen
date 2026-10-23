import { db, materialMovements, materials, partners, productMaterials, productionOrders, products } from '@triplen/db'
import { and, asc, desc, eq, getTableColumns, notInArray } from 'drizzle-orm'
import { coverageSets, isLow, level, type Usage } from '@/components/inventory/materials'

/** The recipe rows of the ACTIVE sets that use each material (draft and archived sets are not coming up for production). */
async function activeUsages(materialId?: string) {
  const rows = await db
    .select({ materialId: productMaterials.materialId, size: productMaterials.size, quantity: productMaterials.quantity })
    .from(productMaterials)
    .innerJoin(products, eq(products.id, productMaterials.productId))
    .where(and(eq(products.status, 'active'), materialId ? eq(productMaterials.materialId, materialId) : undefined))
  const byMaterial = new Map<string, Usage[]>()
  for (const r of rows) byMaterial.set(r.materialId, [...(byMaterial.get(r.materialId) ?? []), { size: r.size, quantity: r.quantity }])
  return byMaterial
}

async function loadMaterials(id?: string) {
  const [rows, usages] = await Promise.all([
    db
      .select({ ...getTableColumns(materials), supplierName: partners.name })
      .from(materials)
      .leftJoin(partners, eq(partners.id, materials.supplierId))
      .where(id ? eq(materials.id, id) : undefined)
      .orderBy(desc(materials.active), asc(materials.name)),
    activeUsages(id),
  ])
  return rows.map((m) => ({
    ...m,
    /** "cukup ±N set": null without a recipe. */
    sets: coverageSets(m.onHand, usages.get(m.id) ?? []),
    /** 0 to 1 for the level bar: null without a reorder threshold. */
    level: level(m.onHand, m.reorderBelow),
    low: isLow(m.onHand, m.reorderBelow),
  }))
}

export type MaterialRow = Awaited<ReturnType<typeof loadMaterials>>[number]

/** Every material, active ones first, with its coverage and level. */
export const listMaterials = () => loadMaterials()

export async function getMaterial(id: string): Promise<MaterialRow | undefined> {
  return (await loadMaterials(id))[0]
}

/**
 * The suppliers a material can name: the active ones, plus `currentId` even if it has been deactivated since, so
 * opening and saving a material never silently drops its supplier.
 */
export async function listSupplierOptions(currentId?: string | null) {
  const rows = await db.query.partners.findMany({ where: eq(partners.kind, 'supplier'), columns: { id: true, name: true, active: true }, orderBy: asc(partners.name) })
  return rows.filter((p) => p.active || p.id === currentId)
}

/** The newest movements of a material, newest first, with the partner (supplier or tailor) and production order they point at. */
export const listMovements = (materialId: string, limit = 20) =>
  db
    .select({
      id: materialMovements.id,
      createdAt: materialMovements.createdAt,
      reason: materialMovements.reason,
      delta: materialMovements.delta,
      unitCostIdr: materialMovements.unitCostIdr,
      note: materialMovements.note,
      partnerName: partners.name,
      orderNumber: productionOrders.number,
    })
    .from(materialMovements)
    .leftJoin(partners, eq(partners.id, materialMovements.partnerId))
    .leftJoin(productionOrders, eq(productionOrders.id, materialMovements.productionOrderId))
    .where(eq(materialMovements.materialId, materialId))
    .orderBy(desc(materialMovements.createdAt))
    .limit(limit)

export type MovementRow = Awaited<ReturnType<typeof listMovements>>[number]

/** The production orders that can still be sent material (not done, not cancelled), newest first, for the "Kirim ke penjahit" select. */
export const listOpenOrders = () =>
  db
    .select({ id: productionOrders.id, number: productionOrders.number, setName: products.name, tailorName: partners.name })
    .from(productionOrders)
    .innerJoin(products, eq(products.id, productionOrders.productId))
    .innerJoin(partners, eq(partners.id, productionOrders.tailorId))
    .where(notInArray(productionOrders.stage, ['done', 'cancelled']))
    .orderBy(desc(productionOrders.createdAt))
