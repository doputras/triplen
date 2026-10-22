import type { CartView } from '@triplen/db'
import { Button, formatIDR } from '@triplen/ui'

export function BagSummary({ bag }: { bag: CartView }) {
  const blocked = bag.lines.some((l) => l.quantity > l.maxQuantity)
  return (
    <div className="flex flex-col gap-4">
      <section aria-label="Ringkasan" className="flex flex-col gap-2.5 rounded-md border border-line bg-linen-raised p-4 text-label">
        <div className="flex justify-between gap-3">
          <span>Subtotal · {bag.count} barang</span>
          <span className="tabular-nums">{formatIDR(bag.subtotalIdr)}</span>
        </div>
        {bag.discountIdr > 0 && bag.voucher && (
          <div className="flex justify-between gap-3 text-success">
            <span>Voucher {bag.voucher.code}</span>
            <span className="tabular-nums">- {formatIDR(bag.discountIdr)}</span>
          </div>
        )}
        {bag.giftWrap && (
          <div className="flex justify-between gap-3">
            <span>Bungkus hadiah</span>
            <span>Gratis</span>
          </div>
        )}
        <p className="m-0 text-ink-muted">Ongkir dihitung di langkah berikutnya</p>
        <hr className="m-0 border-0 border-t border-line" />
        <div className="flex items-baseline justify-between gap-3">
          <span className="font-semibold">Total sementara</span>
          <span className="text-[18px] font-semibold tabular-nums">{formatIDR(bag.totalBeforeShippingIdr)}</span>
        </div>
      </section>
      <div className="flex flex-col gap-3">
        <Button href="/checkout" size="lg" full disabled={blocked}>
          Lanjut ke pengiriman
        </Button>
        {blocked && <p className="m-0 text-center text-body-sm text-danger">Periksa jumlah di atas dulu: ada ukuran yang stoknya tidak cukup.</p>}
        <p className="m-0 text-center text-caption text-ink-muted">QRIS · Virtual Account · E-wallet · Kartu · PayLater</p>
      </div>
    </div>
  )
}
