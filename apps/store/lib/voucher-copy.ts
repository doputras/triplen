import type { VoucherProblem } from '@triplen/db'
import { formatIDR } from '@triplen/ui'

// Customer copy for voucher problems. Plain module: the bag action (applying a code) and VoucherField
// (a code already on the bag that stopped qualifying) both use it. Bahasa Indonesia, "kamu", calm.

/** `onBag`: the code is already on the bag, so the sentence says the discount isn't counted rather than refusing it. */
export function voucherMessage(reason: 'unknown' | VoucherProblem, minSubtotalIdr = 0, onBag = false): string {
  switch (reason) {
    case 'unknown':
      return 'Kode ini tidak kami kenali.'
    case 'inactive':
      return 'Kode ini sudah tidak berlaku.'
    case 'expired':
      return 'Kode ini sudah lewat masa berlakunya.'
    case 'min_subtotal':
      return onBag
        ? `Belanjamu belum mencapai ${formatIDR(minSubtotalIdr)}, jadi potongannya belum berlaku.`
        : `Kode ini berlaku untuk belanja minimal ${formatIDR(minSubtotalIdr)}.`
  }
}
