import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'
import {
  AnnouncementBar,
  Badge,
  Button,
  CareLabel,
  DetailCallout,
  HangTag,
  ICON_NAMES,
  Icon,
  InlineMessage,
  Logo,
  PatternSwatch,
  PriceTag,
  ProductCard,
  QuantityStepper,
  RicRacDivider,
  SWATCHES,
  SizeChart,
  SizePicker,
  SplitHeadline,
  TextField,
  type SwatchKey,
} from '@triplen/ui'
import { SizeDemo, SwatchDemo, WishlistCardDemo } from './Interactive'

export const metadata: Metadata = { title: 'UI gallery', robots: { index: false } }

const PHOTO = '/products/sky-gingham-set.jpg'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h3 className="serif text-heading-2 text-ink">{title}</h3>
      {children}
    </section>
  )
}

function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`flex flex-wrap items-center gap-4 ${className ?? ''}`}>{children}</div>
}

function Caption({ children }: { children: ReactNode }) {
  return <p className="m-0 text-caption text-ink-muted">{children}</p>
}

function Gallery({ theme }: { theme: 'Day' | 'Night' }) {
  const t = theme.toLowerCase()
  return (
    <div className="mx-auto flex max-w-page flex-col gap-12 px-4 py-12 md:px-8">
      <h2 className="serif text-heading-1 text-ink">{theme}</h2>

      <Section title="Icon">
        <div className="grid grid-cols-[repeat(auto-fill,minmax(112px,1fr))] gap-4">
          {ICON_NAMES.map((name) => (
            <div key={name} className="flex flex-col items-center gap-2 rounded-md bg-linen-raised p-3 inset-ring-1 inset-ring-line">
              <Icon name={name} />
              <Caption>{name}</Caption>
            </div>
          ))}
        </div>
        <Row>
          <Icon name="bag" size={32} label="Tas belanja" />
          <Caption>size 32 with label (role=img)</Caption>
          <Icon name="heart" size={20} strokeWidth={2} className="text-plum" />
          <Caption>size 20, stroke 2, text-plum</Caption>
        </Row>
      </Section>

      <Section title="Logo">
        <Row className="items-end">
          <div className="flex flex-col gap-2 rounded-md bg-linen-raised p-4 inset-ring-1 inset-ring-line">
            <Logo variant="lockup" ink="gold" />
            <Caption>lockup gold, on linen-raised</Caption>
          </div>
          <div className="flex flex-col gap-2 rounded-md bg-plum-deep p-4">
            <Logo variant="lockup" ink="cream" />
            <p className="m-0 text-caption text-on-plum-deep">lockup cream, on plum-deep</p>
          </div>
          <div className="flex flex-col gap-2 rounded-md bg-oat p-4">
            <Logo variant="lockup" ink="night" />
            <Caption>lockup night, on oat</Caption>
          </div>
        </Row>
        <Row className="items-end">
          <div className="flex flex-col gap-2 rounded-md bg-linen-raised p-4 inset-ring-1 inset-ring-line">
            <Logo variant="mark" ink="gold" />
            <Caption>mark gold</Caption>
          </div>
          <div className="flex flex-col gap-2 rounded-md bg-plum-deep p-4">
            <Logo variant="mark" ink="cream" height={32} alt="" />
            <p className="m-0 text-caption text-on-plum-deep">mark cream, 32px</p>
          </div>
          <div className="flex flex-col gap-2 rounded-md bg-oat p-4">
            <Logo variant="mark" ink="night" height={24} alt="" />
            <Caption>mark night, 24px</Caption>
          </div>
        </Row>
      </Section>

      <Section title="Button">
        <Row>
          <Button>Tambah ke keranjang</Button>
          <Button variant="secondary">Lihat detail</Button>
          <Button variant="quiet">Lanjut belanja</Button>
        </Row>
        <Row>
          <Button size="sm">Small</Button>
          <Button size="md">Medium</Button>
          <Button size="lg">Large</Button>
          <Button size="lg" variant="secondary">
            Large secondary
          </Button>
          <Button size="sm" variant="quiet">
            Small quiet
          </Button>
        </Row>
        <Row>
          <Button icon="bag">Dengan ikon</Button>
          <Button variant="secondary" iconAfter="chevron-right">
            Ikon di akhir
          </Button>
          <Button variant="quiet" icon="chat">
            Chat WhatsApp
          </Button>
          <Button icon="plus" aria-label="Tambah" />
          <Button variant="secondary" icon="heart" aria-label="Simpan" />
        </Row>
        <Row>
          <Button disabled>Disabled primary</Button>
          <Button variant="secondary" disabled>
            Disabled secondary
          </Button>
          <Button variant="quiet" disabled>
            Disabled quiet
          </Button>
          <Button href="#link">Link (next/link)</Button>
          <Button href="#link" variant="secondary">
            Link secondary
          </Button>
        </Row>
        <Button full size="lg" icon="bag">
          Full width
        </Button>
      </Section>

      <Section title="Badge">
        <Row>
          <Badge>Neutral</Badge>
          <Badge tone="new">Baru</Badge>
          <Badge tone="limited">Limited</Badge>
          <Badge tone="sale">Hemat 20%</Badge>
          <Badge tone="success">Tersedia</Badge>
          <Badge tone="soldout">Habis</Badge>
        </Row>
      </Section>

      <Section title="PriceTag">
        <Row className="items-start gap-12">
          <PriceTag price={289000} />
          <PriceTag price={231200} compareAt={289000} />
          <PriceTag price={231200} compareAt={289000} showSaving={false} />
          <PriceTag price={429000} size="lg" />
          <PriceTag price={343200} compareAt={429000} size="lg" />
        </Row>
      </Section>

      <Section title="PatternSwatch">
        <Row>
          {(Object.keys(SWATCHES) as SwatchKey[]).map((key) => (
            <div key={key} className="flex flex-col items-center gap-1">
              <PatternSwatch swatch={key} label={key} />
              <Caption>{key}</Caption>
            </div>
          ))}
        </Row>
        <Row>
          <PatternSwatch pattern="dot" color="var(--color-fabric-cherry)" label="dot" />
          <PatternSwatch pattern="gingham" color="var(--color-fabric-sky)" label="gingham" />
          <PatternSwatch pattern="stripe" color="var(--color-fabric-cornflower)" label="stripe" />
          <PatternSwatch pattern="ticking" color="var(--color-fabric-cherry)" label="ticking" />
          <PatternSwatch pattern="solid" color="var(--color-fabric-plum-satin)" label="solid" />
          <PatternSwatch pattern="image" image={PHOTO} imagePosition="40% 30%" label="image" />
          <Caption>dot, gingham, stripe, ticking, solid, image</Caption>
        </Row>
        <Row>
          <PatternSwatch swatch="sky" label="sky, selected" selected />
          <PatternSwatch swatch="satin" size={24} label="satin 24px" />
          <PatternSwatch swatch="paisley" size={48} label="paisley 48px" />
          <Caption>selected ring, 24px, 48px</Caption>
        </Row>
        <SwatchDemo />
        <Caption>Button swatches (aria-pressed), 44px hit area.</Caption>
      </Section>

      <Section title="SizePicker">
        <div className="grid gap-8 md:grid-cols-2">
          <SizePicker name={`size-${t}-a`} defaultValue="M" />
          <SizePicker
            name={`size-${t}-b`}
            defaultValue="L"
            sizes={[{ size: 'S' }, { size: 'M' }, { size: 'L' }, { size: 'XL', available: false }, { size: 'XXL' }]}
            note="XL habis. Kabari aku saat tersedia"
          />
          <SizePicker name={`size-${t}-c`} />
          <SizeDemo key={t} name={`size-${t}-d`} />
        </div>
      </Section>

      <Section title="QuantityStepper">
        <Row>
          <QuantityStepper />
          <QuantityStepper defaultValue={3} min={1} max={5} label="Jumlah set" />
          <QuantityStepper defaultValue={1} min={1} max={1} />
        </Row>
      </Section>

      <Section title="TextField">
        <div className="grid gap-6 md:grid-cols-2">
          <TextField label="Nama lengkap" placeholder="Nama penerima" />
          <TextField label="Nomor WhatsApp" hint="Dipakai untuk kabar pengiriman." inputMode="tel" placeholder="08xx xxxx xxxx" />
          <TextField label="Kode voucher" defaultValue="TIDURPULAS" action={<Button variant="secondary">Pakai</Button>} />
          <TextField label="Email" type="email" defaultValue="kamu@contoh" error="Alamat email belum lengkap." />
          <TextField label="Catatan" disabled defaultValue="Tidak bisa diubah" />
        </div>
      </Section>

      <Section title="InlineMessage">
        <div className="flex flex-col gap-3">
          <InlineMessage tone="info">Pesanan dikirim dari Bandung dalam 1 sampai 2 hari kerja.</InlineMessage>
          <InlineMessage tone="success" title="Voucher dipakai">
            TIDURPULAS memotong 10% dari total belanja.
          </InlineMessage>
          <InlineMessage tone="danger" title="Pembayaran belum berhasil">
            Coba lagi atau pilih cara bayar lain.
          </InlineMessage>
          <InlineMessage tone="gift">Bungkus hadiah gratis untuk setiap set.</InlineMessage>
          <InlineMessage tone="info" icon="truck" title="Gratis ongkir">
            Untuk belanja di atas Rp 500.000.
          </InlineMessage>
        </div>
      </Section>

      <Section title="SplitHeadline">
        <Row className="items-end gap-10">
          <SplitHeadline bold="Care" italic="guide." size="sm" />
          <SplitHeadline bold="Size" italic="chart." size="md" />
          <SplitHeadline bold="New" italic="in." size="lg" as="h3" />
        </Row>
        <div className="rounded-md bg-plum-deep p-6">
          <SplitHeadline bold="Sleep" italic="well." size="md" tone="inverse" />
        </div>
      </Section>

      <Section title="RicRacDivider">
        <div className="flex flex-col gap-4">
          <RicRacDivider />
          <RicRacDivider tone="gold" />
          <RicRacDivider tone="ink" />
        </div>
      </Section>

      <Section title="AnnouncementBar">
        <div className="flex flex-col gap-3">
          <AnnouncementBar>Gratis ongkir untuk belanja di atas Rp 500.000.</AnnouncementBar>
          <AnnouncementBar icon="sparkle" href="#koleksi" linkLabel="Lihat koleksi">
            Koleksi baru sudah tiba.
          </AnnouncementBar>
          <AnnouncementBar icon={false}>Tanpa ikon.</AnnouncementBar>
        </div>
      </Section>

      <Section title="CareLabel">
        <CareLabel />
        <CareLabel compact />
        <CareLabel items={['care-wash-30', 'care-no-bleach', 'care-iron-low', 'care-no-tumble', 'care-line-dry', 'care-no-dryclean']} />
      </Section>

      <Section title="SizeChart">
        <SizeChart highlight="M" />
        <SizeChart garment="long-pants" highlight="L" />
      </Section>

      <Section title="DetailCallout">
        <Row className="items-start gap-6">
          <DetailCallout image={PHOTO} label="Detail Kerah" zoom={2.4} position="48% 22%" />
          <DetailCallout image={PHOTO} label="Detail Saku" zoom={2} position="30% 55%" shape="round" />
          <DetailCallout image={PHOTO} label="Motif Bahan" zoom={3} position="70% 70%" />
          <DetailCallout image={PHOTO} label="Tampak penuh" alt="Sky Gingham Set" />
        </Row>
      </Section>

      <Section title="HangTag">
        <Row className="items-start gap-8">
          <HangTag side="front" />
          <HangTag
            side="back"
            product="Plum Satin Set"
            cut="LONG SLEEVE · LONG LEGS"
            size="L"
            composition="100% poliester satin"
            price={429000}
            sku="TN-PLUM-LSLL-L"
            care={['care-wash-30', 'care-no-bleach', 'care-iron-low', 'care-no-tumble', 'care-line-dry']}
          />
          <HangTag side="back" />
        </Row>
      </Section>

      <Section title="ProductCard">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <ProductCard image="/products/sky-gingham-set.jpg" cut="Short sleeve · Short legs" name="Sky Gingham Set" price={289000} badge="Baru" href="#" />
          <ProductCard
            image="/products/cherry-dot-set.jpg"
            hoverImage="/products/blue-stripe-set.jpg"
            cut="Short sleeve · Long legs"
            name="Cherry Dot Set"
            price={255200}
            compareAt={319000}
            badge="Hemat 20%"
            badgeTone="sale"
            href="#"
            swatches={[{ swatch: 'dot', label: 'Cherry Dot' }, { swatch: 'stripe', label: 'Blue Stripe' }, { swatch: 'sky', label: 'Sky Gingham' }]}
          />
          <ProductCard
            image="/products/sage-gingham-set.jpg"
            imagePosition="50% 30%"
            cut="Long sleeve · Long legs"
            name="Sage Gingham Set"
            price={349000}
            badge="Sisa sedikit"
            badgeTone="limited"
            href="#"
            swatches={[
              { swatch: 'sage', label: 'Sage' },
              { swatch: 'sky', label: 'Sky' },
              { swatch: 'dot', label: 'Dot' },
              { swatch: 'stripe', label: 'Stripe' },
              { swatch: 'satin', label: 'Satin' },
              { swatch: 'paisley', label: 'Paisley' },
            ]}
          />
          <ProductCard image="/products/rose-paisley-dress.jpg" name="Rose Paisley Dress" price={299000} soldOut href="#" />
          <WishlistCardDemo key={t} />
          <ProductCard name="Tanpa foto" price={289000} cut="Short sleeve" />
        </div>
        <Caption>Cards: link, hover photo (demo uses another product), sale, swatches with +2, soldOut (auto Habis badge), wishlist toggle, no link or photo.</Caption>
      </Section>
    </div>
  )
}

export default function DevUiPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return (
    <main>
      <div className="bg-linen text-ink">
        <Gallery theme="Day" />
      </div>
      <div data-theme="night" className="bg-linen text-ink">
        <Gallery theme="Night" />
      </div>
    </main>
  )
}
