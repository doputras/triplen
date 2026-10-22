import type { Metadata } from 'next'
import { Button, SplitHeadline } from '@triplen/ui'
import { getBag } from '@/lib/bag'
import { BagLine } from '@/components/bag/BagLine'
import { BagSummary } from '@/components/bag/BagSummary'
import { GiftWrap } from '@/components/bag/GiftWrap'
import { VoucherField } from '@/components/bag/VoucherField'

export const metadata: Metadata = { title: 'Keranjang', robots: { index: false } }

const STEPS = ['Keranjang', 'Pengiriman', 'Bayar']

export default async function BagPage() {
  const bag = await getBag()

  return (
    <main className="mx-auto w-full max-w-page px-[clamp(16px,4vw,32px)] pb-[clamp(48px,6vw,80px)]">
      <header className="flex items-center justify-between gap-4 border-b border-line py-4">
        <SplitHeadline as="h1" bold="Your" italic="bag." size="sm" />
        {bag && bag.lines.length > 0 && (
          <Button variant="quiet" size="sm" href="/koleksi">
            Lanjut belanja
          </Button>
        )}
      </header>

      {bag && bag.lines.length > 0 ? (
        <>
          <ol aria-label="Langkah checkout" className="m-0 flex list-none items-center gap-2 border-b border-line px-0 py-3.5 text-caption font-semibold text-ink-muted">
            {STEPS.map((step, i) => (
              <li key={step} aria-current={i === 0 ? 'step' : undefined} className={`flex items-center gap-1.5 ${i === 0 ? 'text-plum' : ''} ${i > 0 ? 'flex-1' : ''}`}>
                {i > 0 && <span aria-hidden="true" className="h-px flex-1 bg-line" />}
                <span
                  className={`flex size-5 items-center justify-center rounded-full text-[11px] ${i === 0 ? 'bg-plum text-on-plum' : 'border-[1.5px] border-line-strong'}`}
                >
                  {i + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>

          <div className="grid items-start gap-x-[clamp(28px,4vw,56px)] gap-y-6 pt-2 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="flex min-w-0 flex-col gap-5">
              <ul className="m-0 list-none p-0">
                {bag.lines.map((line) => (
                  <BagLine key={line.id} line={line} />
                ))}
              </ul>
              <GiftWrap giftWrap={bag.giftWrap} message={bag.giftMessage} />
              <VoucherField voucher={bag.voucher} />
            </div>
            <div className="lg:sticky lg:top-6">
              <BagSummary bag={bag} />
            </div>
          </div>
        </>
      ) : (
        <section aria-label="Keranjang kosong" className="mx-auto flex max-w-md flex-col items-center gap-4 py-[clamp(56px,10vw,120px)] text-center">
          <p className="serif m-0 text-heading-2 text-ink">Keranjangmu masih kosong.</p>
          <p className="m-0 text-body-lg text-ink-muted">Pilih satu set yang kamu suka. Kami simpan di sini sampai kamu siap.</p>
          <Button href="/koleksi" size="lg">
            Lihat koleksi
          </Button>
        </section>
      )}
    </main>
  )
}
