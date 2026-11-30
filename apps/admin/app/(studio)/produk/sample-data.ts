// Produk & stok sample data, from docs/design/screens/admin/Admin-Inventory.dc.html. Shown with a "Data contoh" label.
// Real on this screen: the size x product matrix, held vs ready-to-sell stock, SKUs, movements and the KPIs built from them.
// "Cukup untuk" and the restock tip use real stock_movements sales of the last 30 days once there are any; until then these apply.

/** Days of cover per product slug. The last two products have no counterpart in the design: placeholders. */
export const SAMPLE_COVER_DAYS: Record<string, number> = {
  'sky-gingham-set': 9,
  'plum-satin-set': 12,
  'cherry-dot-set': 34,
  'sage-gingham-set': 15,
  'blue-stripe-set': 41,
  'rose-paisley-dress': 21,
  'sky-gingham-long-set': 24,
  'sage-gingham-short-set': 18,
}

export const SAMPLE_TIPS: Record<string, string> = {
  'sky-gingham-set': 'XL habis dan 14 orang menunggu. Pesan 30 XL dan 20 L. Kain sky cukup untuk ±16 set, sisanya perlu 54 m lagi.',
  'plum-satin-set': 'L tersisa 2 dengan 1 ditahan. Pesan 15 L dan 10 M sebelum musim kado akhir tahun.',
  'sage-gingham-set': 'S dan XXL di bawah batas. Kain sage tinggal 18 m (±7 set), sudah dipesan lewat PO-2610-02.',
  'rose-paisley-dress': 'M habis sejak 12 Okt. Pesan 15 M; ukuran ini paling laku untuk dress.',
}

export const SEWING = { value: '140 unit', sub: '2 PO ke penjahit' }

export const CHANNEL_SYNC = { channels: ['Website', 'Shopee', 'Tokopedia'], when: '1 mnt lalu' }
