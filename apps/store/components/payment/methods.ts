import type { PaymentMethod } from '@triplen/db'

// What the customer sees for each payment method. The ids are the backend's (PAYMENT_METHODS).

/** Shown to the payer by their bank or wallet. A placeholder until it matches the Midtrans account. */
export const MERCHANT = 'TripleN Sleepwear'

export type Group = 'qris' | 'va' | 'wallet' | 'card' | 'later'
type Choice = { id: PaymentMethod; name: string }

export const BANKS: Choice[] = [
  { id: 'va_bca', name: 'BCA' },
  { id: 'va_mandiri', name: 'Mandiri' },
  { id: 'va_bni', name: 'BNI' },
  { id: 'va_bri', name: 'BRI' },
  { id: 'va_permata', name: 'Permata' },
  { id: 'va_cimb', name: 'CIMB' },
]
export const WALLETS: Choice[] = [
  { id: 'gopay', name: 'GoPay' },
  { id: 'ovo', name: 'OVO' },
  { id: 'dana', name: 'DANA' },
  { id: 'shopeepay', name: 'ShopeePay' },
]
export const PAYLATER: Choice[] = [
  { id: 'kredivo', name: 'Kredivo' },
  { id: 'akulaku', name: 'Akulaku' },
]

export const GROUPS: { id: Group; name: string; desc: string; descWide: string; tag?: string; marks: string[] }[] = [
  { id: 'qris', name: 'QRIS', desc: 'Scan dari aplikasi bank atau e-wallet apa pun', descWide: 'Scan dari aplikasi apa pun', tag: 'Paling cepat', marks: ['QRIS'] },
  { id: 'va', name: 'Virtual Account', desc: 'Transfer ke nomor rekening khusus pesananmu', descWide: 'BCA, Mandiri, BNI, BRI, Permata, CIMB', marks: ['BCA', 'BNI'] },
  { id: 'wallet', name: 'E-wallet', desc: 'Lanjut bayar di aplikasi', descWide: 'GoPay, OVO, DANA, ShopeePay', marks: ['GoPay', 'OVO'] },
  { id: 'card', name: 'Kartu kredit / debit', desc: 'Visa, Mastercard, JCB', descWide: 'Visa, Mastercard, JCB · 3D Secure', marks: ['VISA', 'MC'] },
  { id: 'later', name: 'PayLater', desc: 'Cicil tanpa kartu kredit', descWide: 'Kredivo, Akulaku', marks: ['Kredivo'] },
]

export function groupOf(id: string): Group {
  if (id === 'qris') return 'qris'
  if (id.startsWith('va_')) return 'va'
  if (id === 'card') return 'card'
  if (id === 'kredivo' || id === 'akulaku') return 'later'
  return 'wallet'
}

const NAMES = Object.fromEntries([...BANKS, ...WALLETS, ...PAYLATER].map((c) => [c.id, c.name]))

/** The pay button's label for the chosen method. */
export function payLabel(id: PaymentMethod, total: string): string {
  switch (groupOf(id)) {
    case 'qris':
      return 'Tampilkan kode QRIS'
    case 'va':
      return id === 'va_mandiri' ? 'Buat kode bayar Mandiri' : `Buat nomor VA ${NAMES[id]}`
    case 'wallet':
      return `Bayar dengan ${NAMES[id]}`
    case 'later':
      return `Lanjut ke ${NAMES[id]}`
    case 'card':
      return `Bayar ${total}`
  }
}

/** What happens after tapping pay with each e-wallet. OVO and DANA are charged as QRIS, so they scan; ShopeePay has no QR. */
export const WALLET_NOTE: Record<string, string> = {
  gopay: 'Di ponsel, aplikasi Gojek terbuka untuk konfirmasi. Di komputer, kami tampilkan kode QR untuk kamu scan.',
  ovo: 'Kami tampilkan kode QR untuk kamu scan dari aplikasi OVO.',
  dana: 'Kami tampilkan kode QR untuk kamu scan dari aplikasi DANA.',
  shopeepay: 'Aplikasi Shopee terbuka untuk konfirmasi. Di komputer, pilih QRIS lalu scan dari aplikasi ShopeePay.',
}
