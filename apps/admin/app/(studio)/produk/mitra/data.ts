import { db, materials, partners, productionOrders } from '@triplen/db'
import { and, asc, desc, eq, getTableColumns, notInArray } from 'drizzle-orm'

/** Every partner, active ones first. `openOrders` counts a tailor's production orders in progress, `materialCount` the materials naming a supplier. */
export async function listPartners() {
  return db
    .select({
      ...getTableColumns(partners),
      openOrders: db.$count(productionOrders, and(eq(productionOrders.tailorId, partners.id), notInArray(productionOrders.stage, ['done', 'cancelled']))),
      materialCount: db.$count(materials, eq(materials.supplierId, partners.id)),
    })
    .from(partners)
    .orderBy(desc(partners.active), asc(partners.name))
}

export type PartnerRow = Awaited<ReturnType<typeof listPartners>>[number]

export async function getPartner(id: string) {
  return db.query.partners.findFirst({ where: eq(partners.id, id) })
}
