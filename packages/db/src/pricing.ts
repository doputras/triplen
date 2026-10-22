import type { Voucher } from './schema'

type VoucherRule = Pick<Voucher, 'percentOff' | 'amountOffIdr' | 'minSubtotalIdr' | 'active' | 'expiresAt'>
export type VoucherProblem = 'inactive' | 'expired' | 'min_subtotal'

/** Why a voucher can't apply to this subtotal, or null when it can. */
export function voucherProblem(subtotalIdr: number, v: VoucherRule, now = new Date()): VoucherProblem | null {
  if (!v.active) return 'inactive'
  if (v.expiresAt && v.expiresAt <= now) return 'expired'
  if (subtotalIdr < v.minSubtotalIdr) return 'min_subtotal'
  return null
}

/** Discount in whole Rupiah, never more than the subtotal. */
export function voucherDiscount(subtotalIdr: number, v: VoucherRule | null | undefined, now = new Date()): number {
  if (!v || voucherProblem(subtotalIdr, v, now)) return 0
  const raw = v.percentOff != null ? Math.floor((subtotalIdr * v.percentOff) / 100) : (v.amountOffIdr ?? 0)
  return Math.max(0, Math.min(raw, subtotalIdr))
}

export function orderTotal(subtotalIdr: number, discountIdr: number, shippingIdr: number): number {
  return subtotalIdr - discountIdr + shippingIdr
}
