// Pure data, no database: client components import this through '@triplen/db/payment-methods'.

export const PAYMENT_METHODS = [
  'qris',
  'va_bca',
  'va_bni',
  'va_bri',
  'va_cimb',
  'va_permata',
  'va_mandiri',
  'gopay',
  'shopeepay',
  'ovo',
  'dana',
  'card',
  'kredivo',
  'akulaku',
] as const
export type PaymentMethod = (typeof PAYMENT_METHODS)[number]
export const isPaymentMethod = (s: unknown): s is PaymentMethod => (PAYMENT_METHODS as readonly unknown[]).includes(s)

/** How a method is named to customers (receipts, status pages) and to staff (order lists), as in the store designs. */
export const PAYMENT_LABEL: Record<PaymentMethod, string> = {
  qris: 'QRIS',
  va_bca: 'BCA Virtual Account',
  va_bni: 'BNI Virtual Account',
  va_bri: 'BRI Virtual Account',
  va_cimb: 'CIMB Niaga Virtual Account',
  va_permata: 'Permata Virtual Account',
  va_mandiri: 'Mandiri Bill Payment', // echannel: biller code + bill key, not a VA number
  gopay: 'GoPay',
  shopeepay: 'ShopeePay',
  ovo: 'OVO',
  dana: 'DANA',
  card: 'Kartu kredit / debit',
  kredivo: 'Kredivo',
  akulaku: 'Akulaku',
}

export const paymentLabel = (method: string): string => (isPaymentMethod(method) ? PAYMENT_LABEL[method] : method.toUpperCase())
