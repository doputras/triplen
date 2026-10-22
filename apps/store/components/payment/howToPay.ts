import { groupDigits } from './format'
import { MERCHANT } from './methods'
import type { Tab } from './Instructions'

const NAME = MERCHANT.toUpperCase()

/** QRIS and the wallets that scan it. From the QRIS design. */
export const qrSteps = (app?: string) => [
  app ? `Buka aplikasi ${app}.` : 'Buka aplikasi m-banking atau e-wallet (GoPay, OVO, DANA, ShopeePay, dan lainnya).',
  'Pilih menu Scan atau QRIS, lalu arahkan ke kode di atas. Di ponsel yang sama, simpan QR lalu unggah dari galeri.',
  `Pastikan nama merchant ${MERCHANT} dan nominal sesuai, lalu konfirmasi.`,
]

export const goPaySteps = {
  phone: ['Tekan Buka GoPay, aplikasi Gojek terbuka.', `Pastikan nama merchant ${MERCHANT} dan nominal sesuai.`, 'Konfirmasi dengan PIN GoPay.'],
  desktop: ['Buka aplikasi Gojek di ponselmu, lalu pilih Bayar.', 'Arahkan kamera ke kode QR di layar.', `Pastikan nama merchant ${MERCHANT} dan nominal sesuai, lalu konfirmasi dengan PIN GoPay.`],
}

/** BCA's three channels are from the VA design; the other banks get the same shape with generic steps. */
export function vaTabs(bank: string, vaNumber: string): Tab[] {
  const va = groupDigits(vaNumber)
  if (bank === 'bca') {
    return [
      { id: 'm', label: 'm-BCA', steps: ['Buka BCA mobile, pilih m-Transfer.', 'Pilih BCA Virtual Account.', `Masukkan nomor ${va}, lalu Send.`, `Periksa nama ${NAME} dan nominal, masukkan PIN m-BCA.`] },
      { id: 'k', label: 'KlikBCA', steps: ['Masuk ke KlikBCA Individual.', 'Pilih Transfer Dana, lalu Transfer ke BCA Virtual Account.', 'Masukkan nomor Virtual Account di atas.', 'Konfirmasi dengan KeyBCA Appli 1.'] },
      { id: 'a', label: 'ATM BCA', steps: ['Masukkan kartu ATM dan PIN.', 'Pilih Transaksi Lainnya, Transfer, ke Rek BCA Virtual Account.', 'Masukkan nomor Virtual Account di atas.', 'Periksa detail, lalu pilih Ya.'] },
    ]
  }
  const name = bank.toUpperCase()
  return [
    { id: 'm', label: 'M-banking', steps: [`Buka m-banking ${name}.`, 'Pilih Transfer › Virtual Account.', `Masukkan nomor ${va}, lalu lanjutkan.`, `Periksa nama ${NAME} dan nominal, lalu konfirmasi dengan PIN.`] },
    { id: 'i', label: 'Internet banking', steps: [`Masuk ke internet banking ${name}.`, 'Pilih Transfer › Virtual Account.', 'Masukkan nomor Virtual Account di atas.', 'Periksa detail, lalu konfirmasi.'] },
    { id: 'a', label: 'ATM', steps: ['Masukkan kartu ATM dan PIN.', 'Pilih Transfer › Virtual Account.', 'Masukkan nomor Virtual Account di atas.', 'Periksa detail, lalu pilih Ya.'] },
  ]
}

/** Mandiri has no VA number: a biller code plus a bill key, paid through Multipayment. */
export function billTabs(billerCode: string, billKey: string): Tab[] {
  return [
    {
      id: 'm',
      label: "Livin' by Mandiri",
      steps: ["Buka Livin' by Mandiri, pilih Bayar.", `Pilih Multipayment, lalu penyedia jasa dengan kode perusahaan ${billerCode}.`, `Masukkan kode bayar ${billKey}, lalu lanjutkan.`, `Periksa nama ${NAME} dan nominal, lalu konfirmasi dengan PIN.`],
    },
    {
      id: 'a',
      label: 'ATM Mandiri',
      steps: ['Masukkan kartu ATM dan PIN.', 'Pilih Bayar/Beli, lalu Multipayment.', `Masukkan kode perusahaan ${billerCode}, lalu kode bayar ${billKey}.`, 'Periksa detail, lalu pilih Ya.'],
    },
  ]
}
