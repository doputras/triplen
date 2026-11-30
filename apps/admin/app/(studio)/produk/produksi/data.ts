import { db, materials, partners, productMaterials, productionOrders, products } from '@triplen/db'
import { and, asc, desc, eq, getTableColumns, inArray, sql } from 'drizzle-orm'

const orderColumns = { ...getTableColumns(productionOrders), setName: products.name, setSlug: products.slug, tailorName: partners.name, tailorArea: partners.area }

/** Every production order, open ones first (newest first within each group), with its set and tailor. The fee is for finance roles only: the caller decides whether to show it. */
export function listOrders() {
  return db
    .select(orderColumns)
    .from(productionOrders)
    .innerJoin(products, eq(products.id, productionOrders.productId))
    .innerJoin(partners, eq(partners.id, productionOrders.tailorId))
    .orderBy(sql`${productionOrders.stage} in ('done', 'cancelled')`, desc(productionOrders.createdAt))
}

export type OrderRow = Awaited<ReturnType<typeof listOrders>>[number]

export async function getOrder(number: string): Promise<OrderRow | undefined> {
  const [row] = await db
    .select(orderColumns)
    .from(productionOrders)
    .innerJoin(products, eq(products.id, productionOrders.productId))
    .innerJoin(partners, eq(partners.id, productionOrders.tailorId))
    .where(eq(productionOrders.number, number))
  return row
}

/** The sets a PO can be made for (any that is not archived) with the sizes each offers. */
export async function listSetOptions() {
  const rows = await db.query.products.findMany({
    where: inArray(products.status, ['draft', 'active']),
    columns: { id: true, name: true, status: true },
    with: { variants: { columns: { size: true }, orderBy: (v, { asc }) => [asc(v.size)] } },
    orderBy: asc(products.name),
  })
  return rows.map((p) => ({ id: p.id, name: p.status === 'draft' ? `${p.name} (draf)` : p.name, sizes: p.variants.map((v) => v.size) }))
}

/** The tailors a PO can go to: active ones only. */
export function listTailorOptions() {
  return db
    .select({ id: partners.id, name: partners.name, area: partners.area })
    .from(partners)
    .where(and(eq(partners.kind, 'tailor'), eq(partners.active, true)))
    .orderBy(asc(partners.name))
}

/** The set's recipe with each material's name, unit and what is on hand. */
export function getRecipeWithStock(productId: string) {
  return db
    .select({
      materialId: productMaterials.materialId,
      size: productMaterials.size,
      quantity: productMaterials.quantity,
      isMain: productMaterials.isMain,
      name: materials.name,
      unit: materials.unit,
      onHand: materials.onHand,
    })
    .from(productMaterials)
    .innerJoin(materials, eq(materials.id, productMaterials.materialId))
    .where(eq(productMaterials.productId, productId))
}
