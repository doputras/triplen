# Spec: Collections, catalog & production back office, manual orders and shipping labels

Status: **Approved 2026-10-22**, with the open questions still being answered · SDD phase 1 (Specify).

## Objective

Three features in one spec. They share the schema and the admin's Produk & stok area.

- **A. Collection separators on the store.** Today's single editorial tile (mood photo on plum-deep, eyebrow, serif
  headline with an italic accent, CTA) becomes **one card per collection**. When TripleN launches a collection, the
  grid shows that collection's card first and then its sets. The card opens a collection page.
- **B. Produk & stok becomes a working back office.** Staff can add and edit sets (photos, sizes, SKUs), collections,
  materials (fabric, trim, buttons) and their stock, tailors and suppliers. They can record what each set consumes
  per size and track production orders (PO) to tailors. The sample panels "Produksi berjalan", "Bahan baku & trim"
  and the "Sedang dijahit" KPI switch to real data.
- **C. Manual orders + shipping labels.** Staff can enter orders from WhatsApp, Instagram, Shopee, Tokopedia and
  offline sales as real orders. They can download 100×150 mm PDF shipping labels, one or many at a time, built on
  the provided template with black-and-white decorations.

Users: staff in TripleN Studio (admin); store customers (A).

### Decisions from Q&A (2026-10-22)

| Topic | Decision |
| --- | --- |
| Manual order | Saved as a **real order**: shows in Pesanan, takes stock, counts in revenue and CRM |
| Production | **PO tracking, no automatic stock.** Fabric out and finished goods in are recorded by hand |
| Photos | **Supabase Storage**; local dev without keys saves to `apps/store/public/uploads/` |
| Grid grouping | Separators only on the default view (**Semua + Terbaru**); a motif filter or price sort shows a flat grid |
| Fabric usage | **Per size, many materials** per set |
| Label QR | **Instagram** (`instagram.com/triplen.collections`), the same on every label |
| Multi-item orders | **List every item** in Product Details |
| Label output | **Direct PDF download** (pdf-lib) |
| Collection card link | A **collection page** `/koleksi/[slug]` |
| New fabrics on the store | **Swatch from fabric**: each material has a swatch, and a set shows its main fabric's swatch. The 5 motif filters stay fixed |
| Bulk labels | **Yes**: tick orders in Pesanan and get one PDF |
| Who manages catalog/production | **All stock roles** (owner, admin, fulfillment) |
| Label copy | **English, as the template** (Receiver / Store / Product Details) |
| Manual order fields | Channel, price override + discount, courier + shipping cost, payment method + paid/unpaid |
| Launch | **Manual publish** (draft → live), no scheduling |
| Label decoration | Ric-rac, leaf sprigs, scalloped hem, moon & stars, all black on white |
| Home top (added later) | Hero fan cards → **one coupon per collection (edition)**, same card shape as today. Spotlight panel → **that edition's banner**. "Yang masih kamu pikirkan" → **that edition's sets** |
| Collection page | **Reuse the home pieces**: edition banner on top, then the collection's sets |
| Shipping | **RajaOngkir live couriers and rates for the store checkout and manual orders.** A curated courier list showing every service. GoSend Same Day stays as a flat Rp 25.000 for Bandung/Cimahi. No account yet: build against a mock, and go live when the key is set |
| Weight | A **"Berat (gram)" field per set** (default 300 g) |
| Label | **Fraunces** (adds `@pdf-lib/fontkit`). Order number + courier/service in small text. Sender details fixed in code |
| Masked phones | Shopee/Tokopedia orders accept any phone text (no CRM link) |
| Sample seed | The 8 sample sets are split into **3 sample editions** |

---

## A. Collection separators

### Data

```
collections
  id            uuid pk
  slug          text unique                 -- kebab-case, used by /koleksi/[slug]
  number        text                        -- "01", the edition N° on its coupon; auto, editable
  name          text                        -- "Edisi musim hujan" (admin + collection page)
  blurb         text null                   -- ≤ 160 chars, the home banner's short paragraph
  eyebrow       text                        -- "Untuk malam hujan"
  headline      text                        -- "Satin plum yang jatuh"
  headlineAccent text null                  -- "pelan." rendered italic after the headline
  ctaLabel      text default 'Lihat koleksi'
  image         text                        -- banner photo URL
  status        collection_status ('draft' | 'live') default 'draft'
  sortOrder     integer                     -- store order, ascending; a new collection gets min - 1 (lands on top)
  createdAt, updatedAt

products.collectionId  uuid null → collections.id (on delete set null)
```

### Store behaviour

1. **Visibility = launch.** A set appears on the store (grid, product page, search) only when `products.status =
   'active'` **and** it has no collection or its collection is `live`. To launch, staff prepare the collection and
   its sets, then switch the collection to live.
2. **Grouped view** (motif "Semua" and sort "Terbaru"), on the home grid **and** on `/koleksi`:
   - For each live collection with at least one visible set, in `sortOrder` order: the **collection card**, then its
     sets in `products.sortOrder` order.
   - Sets without a collection come last, without a card.
   - The card always **starts a new row** and spans 2 columns: it is full width on mobile (2 columns), and half a
     row on md (3 columns) and lg (4 columns), next to the collection's first sets. `grid-flow-dense` is removed so
     collections never mix. A collection's last row may end with empty cells.
3. **Flat view** (any motif filter or price sort): a plain grid, with no cards.
4. The card looks exactly like today's `EditorialTile` (photo at 55% opacity on plum-deep, gradient, eyebrow, serif
   headline with italic accent, CTA + chevron), filled from the collection row, and links to `/koleksi/[slug]`.
5. The hardcoded Plum Satin tile is deleted. The seed splits the 8 sample sets into **3 sample editions**:
   - **"Edisi musim hujan"** (today's tile copy and mood photo): Plum Satin, Rose Paisley, Cherry Dot;
   - **"Gingham klasik"**: Sky, Sage, and the other two gingham sets;
   - **"Garis & polkadot"**: Blue Stripe + the rest.

   Each gets a mood photo, eyebrow, headline and blurb, all placeholder copy.
6. **Collection page `/koleksi/[slug]`** reuses the home pieces:
   - the **edition banner** (A2.2, without arrows/dots), then the collection's visible sets in the grid (flat, no
     separator card);
   - the page title is the collection name;
   - it returns 404 when the collection is draft or missing.

### Acceptance

- [ ] With 2 live collections (A sortOrder 0, B sortOrder 1) and 1 set without a collection, the home grid renders
      card A, A's sets, card B, B's sets, then the set without a collection.
- [ ] Selecting "Gingham" or "Harga ↑" removes every card. Returning to Semua + Terbaru brings them back.
- [ ] Sets in a draft collection are absent from the home grid and `/koleksi`, and their `/set/[slug]` returns 404.
      Switching the collection to live shows them without a deploy.
- [ ] Each card starts at column 1 at 390px, 768px and 1440px widths.
- [ ] `/koleksi/[slug]` returns 200 for a live collection and 404 for a draft one.

### A2. Home top: edition coupons, edition banner, edition sets

Today the home goes: hero video + fanned set cards (`FanCards`) → the opened set (`Spotlight`) → "Yang masih kamu
pikirkan" (`RecentlyViewed`) → the grid. It becomes:

```
Hero video + headline           unchanged
  └ Coupon fan                  one coupon per live collection, sortOrder order, max 7 (the newest 7)
Edition banner                  in Spotlight's place (still overlapping the hero's bottom)
Edition sets row                in "Yang masih kamu pikirkan"'s place
"The collection." grid          as in A (separator cards)
```

1. **Coupon fan.** The card shape and motion stay **exactly as today's fan cards**: same size, cream card, arched
   photo with the gold ring, inner rule, dotted line, scalloped hem, tilt, lift when selected, and scroll on phones.
   Only the content changes:

   | Card slot | Today | Coupon |
   | --- | --- | --- |
   | Arched photo | The set's photo | The collection's `image` |
   | N° line | "N° 04" + fabric swatch | "Edisi N° {number}", no swatch |
   | Name | Set name | Collection name |
   | Bottom line | Price | "{n} set" |

   The newest (top) collection is selected on load. The fan works with 1 to 7 coupons.
2. **Edition banner** (layout from your first reference's red part, in TripleN tokens):
   - Left: the main photos of the picked collection's first 4 visible sets, side by side (2 on phones), each linking
     to its set.
   - Right:
     - a badge, "Edisi baru" on the newest collection and "Edisi N° {number}" on the others;
     - the headline with its italic accent;
     - the blurb;
     - "Lihat koleksi" → `/koleksi/[slug]`, the view's one plum primary button.
   - Previous/next arrows ("Edisi sebelumnya" / "Edisi berikutnya") and dots, kept in sync with the coupon fan.
     There is one selection state: today's `SetBook` context, now holding the picked collection.
   - The banner region is `aria-live="polite"`, so a change of edition is announced.
3. **Edition sets row:** the heading is the collection name, with the sub line "{n} set · dijual sebagai satu set
   lengkap" and a "Lihat semua" link to `/koleksi/[slug]`. A horizontal scroll row of the grid's `CatalogCard`s
   (with their quick add) for the picked collection's visible sets.
4. **Removed from home:** the one-set Spotlight (its size picker and add-to-bag; adding still works from the cards'
   quick add and the product page) and the home "Yang masih kamu pikirkan". The product page keeps its own
   recently-viewed row. Components left unused are deleted.
5. **No live collection:** the hero shows its headline without a fan, the banner and the row are hidden, and the
   grid is flat.
6. Banner photos come from the sets automatically: there is nothing extra to upload. The separator card in the grid
   keeps using the collection's own `image`.

#### Acceptance

- [ ] With 3 live collections, the fan shows 3 coupons, newest first and selected.
- [ ] Picking the 2nd coupon changes the banner (photos, badge "Edisi N° …", headline, blurb, link) and the sets row
      to that collection.
- [ ] The banner arrows move the fan's selection too, and the reverse.
- [ ] The banner and sets row only ever show visible sets (see A.1).
- [ ] The home renders with 0, 1 and 7 live collections without layout breakage at 390px and 1440px.
- [ ] Keyboard: arrow keys move through the coupons (radiogroup), and the arrows and dots are reachable buttons with
      labels.

---

## B. Catalog & production back office

### Admin information architecture

"Produk & stok" keeps its single nav entry and gains tabs under the page header:

| Tab | Routes | What |
| --- | --- | --- |
| Stok | `/produk` | Today's page; its sample panels become real (see B5, B3) |
| Set | `/produk/set`, `/produk/set/baru`, `/produk/set/[id]` | Sets: list, create, edit, materials per size |
| Koleksi | `/produk/koleksi`, `…/baru`, `…/[id]` | Collections (A) |
| Bahan | `/produk/bahan`, `…/baru`, `…/[id]` | Materials and their stock movements |
| Produksi | `/produk/produksi`, `…/baru`, `…/[number]` | Production orders to tailors |
| Mitra | `/produk/mitra`, `…/baru`, `…/[id]` | Tailors and suppliers |

**Access:** every route and action here requires `STOCK_ROLES` (owner, admin, fulfillment). Any stock role can
enter costs (material purchase price, tailor fee). Costs and HPP are **displayed** only to `FINANCE_ROLES`, as on
the current stock page. There are no design mockups for these screens, so they use the existing Studio components
(`PageHeader`, `Panel`, `DataTable`, `FilterTabs`, `StatusPill`, `SelectField`, `EmptyState`, `@triplen/ui`
`Button`/`TextField`). Copy is in Bahasa and uses "kamu".

### B1. Sets (products)

**Form fields**

| Field | Rule |
| --- | --- |
| Nama set | Required, ≤ 60 characters |
| Slug | Auto from the name, editable, kebab-case, unique |
| N° | Auto: the next free 2-digit number; editable |
| Koleksi | Optional select |
| Motif | One of the 5 store filters: gingham, dot, stripe, satin, dress |
| Potongan | Lengan pendek/panjang × Celana pendek/panjang, or Dress. **Derives** `cutLine` ("Short Sleeve · Long Legs" / "Sleep Dress"), `inside` ("Atasan lengan pendek + celana panjang" / "Satu dress tidur") and the SKU cut code (`SSSL`, `SSLL`, `LSSL`, `LSLL`, `DRSS`) |
| Kode SKU | 4 uppercase letters, auto from the name (Sky Gingham → `SKYG`), editable. SKU = `TN-{kode}-{cut}-{size}`, unique |
| Ukuran | Checkboxes S–XXL (default: all). A size can be removed only while it has no stock, no hold and no movements |
| Harga / Harga coret | Integer IDR > 0; harga coret optional and > harga |
| Berat (gram) | Integer 50–5000, default 300. Drives the shipping rates (D) |
| Baru / Limited | Checkboxes |
| Sejuk / Lembut / Jatuh | 1–5 each |
| Deskripsi / Keterangan kain | ≤ 400 / ≤ 300 characters |
| Foto | 1–6 photos (jpg/png/webp, ≤ 5 MB each, uploaded one at a time). Reorder with up/down; the first is the main photo |
| Bahan per ukuran | See B3. One row is marked **kain utama**: its swatch becomes the set's swatch on the store |
| Status | Draf / Aktif / Diarsipkan. New sets start as Draf. **Aktif** requires ≥ 1 photo and ≥ 1 size |

- Creating a set creates one variant per size with stock 0. Stock comes in through the existing "Terima barang".
- Sets are never deleted, only archived, because orders reference them.
- **Store swatch:** the main material's swatch if one is set, else today's `products.swatch` key. A swatch value is a
  named key (`sky`, `sage`, …), a hex colour, or an uploaded fabric photo URL. One resolver,
  `swatchStyle(value)` in `@triplen/ui`, turns it into CSS for the store cards, the store chips and the admin.

### B2. Collections

The form covers the fields in A's data block: banner photo upload (landscape, ≥ 1200px wide recommended), status,
and "Urutan" (sortOrder). Sets are assigned from the set form. The collection's edit page lists its sets with links.
The list shows name, status pill, number of sets and order.

### B3. Materials (Bahan baku & trim) and usage per size

```
materials
  id, name, kind ('fabric' | 'trim' | 'accessory'), unit ('m' | 'pcs')
  swatch        text null              -- named key | #hex | photo URL
  onHand        numeric(12,2) default 0, check >= 0
  unitCostIdr   integer default 0      -- weighted average, like product_variants
  reorderBelow  numeric(12,2) null     -- at or below = "menipis" (red)
  supplierId    uuid null → partners
  note text null, active boolean default true, createdAt, updatedAt

material_movements                     -- ledger, like stock_movements
  id, materialId, delta numeric(12,2) (≠ 0)
  reason ('purchase' | 'production' | 'adjustment' | 'return')
  unitCostIdr integer null, partnerId uuid null, productionOrderId uuid null, note text null, createdAt

product_materials                      -- the set's recipe
  productId, materialId, size (size enum), quantity numeric(10,3) > 0
  isMain boolean                       -- at most one main material per product
  unique (productId, materialId, size)
```

- **Material page actions** each write one movement and the new `onHand` in a single transaction under a row lock.
  This is the same pattern as `adjustStock`, and `onHand` can never go below 0:
  - **Terima bahan** (purchase): qty > 0, supplier, unit price → moves `unitCostIdr` to the weighted average.
  - **Kirim ke penjahit** (production): qty > 0 → negative delta, linked to a PO and its tailor.
  - **Stok opname** (adjustment): ± difference, not 0.
- **Recipe editor** on the set form: one row per material, one quantity input per offered size, plus the unit.
- **List** columns: swatch, name, kind, on hand + unit, "cukup ±N set", level bar, supplier, a menipis badge.
- **Coverage** "cukup ±N set" = ⌊onHand ÷ u⌋, where u = this material's size-M quantity averaged over the active
  sets that use it (or the average over all sizes when no M row exists). No recipe → no estimate.
  `// ponytail:` heuristic; switch to a per-PO forecast if it misleads.
- **Level bar** = min(1, onHand ÷ (3 × reorderBelow)). There is no bar without a threshold.
- The **"Bahan baku & trim" panel** on `/produk` shows real materials, menipis first. Its subtitle "1 set ≈ X m
  kain" is the average main-fabric quantity at size M over active sets, and is hidden when there are no recipes.

### B4. Partners (Mitra: penjahit & pemasok)

```
partners
  id, kind ('tailor' | 'supplier'), name, contactName null, whatsapp null (normalized 62…),
  area text null, note text null, active boolean default true, createdAt, updatedAt
```

The list is grouped by kind, with a WhatsApp link (`wa.me`) and a count (open POs for tailors, materials supplied
for suppliers). Partners are deactivated, never deleted.

### B5. Production orders (tracking only)

```
production_orders
  id, number unique                    -- PO-YYMM-NN, NN = sequence within the month (PO-2610-03)
  productId → products (restrict), tailorId → partners
  quantities  jsonb Record<Size, number>   -- offered sizes only, total > 0
  stage       po_stage ('fabric' | 'cutting' | 'sewing' | 'qc' | 'done' | 'cancelled') default 'fabric'
  feePerPieceIdr integer null, dueDate date null, note text null
  createdAt, updatedAt, finishedAt null
```

- Stages show as today's 4-step bar: Kain → Potong → Jahit → QC & label. Steps before the current one are full, the
  current one is half, later ones are empty, and done is all full.
- Actions: **"Lanjut ke {tahap}"**, one step forward as a conditional update on the current stage (like
  `advanceOrder`, so a double click changes nothing), and **"Batalkan PO"**.
- The PO page shows **bahan yang dibutuhkan** = Σ (qty per size × recipe quantity) per material, against on hand,
  with shortfalls in red. It links to the material page to record "Kirim ke penjahit".
- Per the decision, a **done PO does not change stock**. Its page shows "Catat barang masuk", linking to
  `/produk?p={slug}&aksi=restock#sesuaikan`.
- `/produk` uses real data for: the **"Sedang dijahit"** KPI (Σ quantities of POs in fabric..qc; sub "N PO ke
  penjahit") and the **"Produksi berjalan"** panel (open POs, newest first; meta "Penjahit {name}, {area} ·
  estimasi selesai {date}").

### Acceptance

- [ ] A stock-role user creates a draft set with 2 photos, sizes M–XL and a 2-material recipe, sets it Aktif in a
      live collection, and sees it on the store with its fabric swatch, with stock 0 ("Kabari aku"/sold-out state).
- [ ] Setting a set Aktif without a photo is refused with a Bahasa error message.
- [ ] Removing size L is refused while L has stock or history.
- [ ] Terima bahan 50 m at Rp 30.000 onto 10 m at Rp 25.000 → onHand 60, unitCost Rp 29.167. Kirim ke penjahit
      70 m from 60 is refused.
- [ ] A PO for 20 M + 20 L of a set whose recipe is M 2.4 m / L 2.6 m shows "100 m kain utama dibutuhkan".
- [ ] Clicking "Lanjut ke Jahit" twice moves the stage once. A done PO leaves `product_variants.stock` unchanged.
- [ ] `/produk` shows no "Data contoh" label on Produksi berjalan, Bahan baku & trim or Sedang dijahit.
- [ ] A user without a stock role gets the existing access-denied behaviour on every new route and action.

---

## C. Manual orders and shipping labels

### C1. Schema changes

- `orders.channel` enum (`website` | `whatsapp` | `instagram` | `shopee` | `tokopedia` | `offline`), default
  `website`.
- `orders.courier` changes from the `courier` enum to **text**: a RajaOngkir courier code (`jne`, `jnt`, `sicepat`,
  …), `gosend`, or `other` (manual orders only; the courier name then goes in `courierService`). Existing rows keep
  their values. `courierService` stays free text (`REG`, `YES`, …). See D.
- Manual payment methods (`orders.paymentMethod` is text, so there is no schema change): `transfer`, `cash`, `cod`,
  `marketplace`.

### C2. Manual order form: `/pesanan/baru` ("Pesanan manual")

Access: `FULFILMENT_ROLES` (owner, admin, fulfillment, support, sales), the roles that already handle orders. A
"Pesanan manual" button sits in the Pesanan page header.

| Section | Fields |
| --- | --- |
| Saluran | WhatsApp / Instagram / Shopee / Tokopedia / Offline (required) |
| Penerima | Nama, nomor HP (for Shopee/Tokopedia any text is accepted, e.g. `******47`), alamat, kecamatan/kota/provinsi/kode pos (filled by the destination search, see D), catatan alamat |
| Barang | Rows of set → size → qty. The unit price is prefilled from the set and editable (override). Available stock is shown, and qty cannot exceed it |
| Diskon | Rp, optional, ≤ subtotal |
| Pengiriman | Live options from D (courier + service + rate; staff may edit the ongkir), or **Lainnya**: courier name, service and ongkir typed by hand |
| Pembayaran | Transfer / Tunai / COD / Marketplace, plus **Sudah dibayar** or **Belum dibayar** |

**On save,** a new `createManualOrder` in `packages/db` runs one transaction: lock the variants, check what's
available, then insert the order (`TN-YYMMDD-XXXX` number and access token as today) and its items (unit price =
override; unit cost snapshot).

- Paid: status `paid`, `paidAt` now, and a `sale` stock movement per line.
- Unpaid: status `pending_payment`, `reserved += qty`, and **no `paymentExpiresAt`**, so the hold cron never expires it.

When the phone number normalizes to an Indonesian mobile, the order links to (or creates) a CRM customer. Otherwise
no customer is linked. The form then redirects to the order page, which has an "Unduh label" button.

**On a pending manual order's page:** "Tandai sudah dibayar" (pending → paid, hold → sale, the same as a settlement)
and "Batalkan" (pending → cancelled, hold released). Website orders keep their gateway flow untouched. "Salin
tautan pelanggan" is hidden on manual orders, and the order list shows the channel. A saved manual order can't be
edited: cancel it and create it again.

### C3. Shipping label PDF

- **Route:** `GET /pesanan/label?n=TN-…&n=TN-…` (admin route handler, `FULFILMENT_ROLES`) →
  `application/pdf`, `Content-Disposition: attachment`. The file name is `label-TN-261022-7KQ4.pdf` for one order,
  `label-{N}-pesanan-2026-10-22.pdf` for several. Max 50 orders per PDF.
- **Which orders:** paid, packed, shipped or delivered, plus pending **manual** orders (COD ships before payment).
  Any other order number gets a 400 with a Bahasa message that lists the refused numbers.
- **Bulk:** the Pesanan list gets a checkbox column inside a plain `<form method="get" action="/pesanan/label">`
  with an "Unduh label" button (no client JS). The order page gets a single "Unduh label" link.
- **Page:** 283.5 × 425.2 pt (100 × 150 mm), one order per page, pure black on white, line weights ≥ 0.75 pt for a
  203 dpi thermal printer.
- **Layout follows the template:**
  1. An outer rounded frame, with small text under its top edge: `{order number} · {courier} {service}` (e.g.
     `TN-261022-7KQ4 · JNE REG`).
  2. The 3N mark (a black version of `mark-night.png`), centred and flanked by **leaf sprigs**.
  3. The Instagram QR in the top right: a static asset generated once, so no QR library is added at runtime.
  4. **Receiver** box: name / phone in local form (`0818…`) / address (line, kecamatan, kota, provinsi, kode pos)
     wrapped to ≤ 4 lines, shrinking 10 → 7 pt to fit.
  5. **Store** box: `0823-8180-3263` / `Jl. Moch Toha, Komp pasar ikan no.55 Kota Bandung` (constants in one admin
     file).
  6. **Product Details** box. One item: exactly the template's 3 rows, `{name} ({cut})`, `{qty} pcs`, `{size}`.
     Several items: one line each, `{name} ({cut}) · {size} · {qty} pcs`, shrinking to fit; after 6 lines it shows
     `+N lainnya`, then a total `{N} pcs` row.
  7. Footer: the "TRIPLE N / COLLECTIONS" wordmark with a small **crescent and sparkle**.
  8. **Ric-rac** zigzag replaces the template's dashed rule under each box heading, and the frame's bottom edge is
     **scalloped**.
- **Cut code** `(LL)`: the sleeve letter + the legs letter from the SKU cut code (`SSSL` → `SS`, `SSLL` → `SL`,
  `LSLL` → `LL`, `LSSL` → `LS`, `DRSS` → `Dress`).
- **Font:** Fraunces, embedded with `@pdf-lib/fontkit` from a static TTF instance cut once from the repo's variable
  font (no font download). It is subset to the glyphs used.

### Acceptance

- [ ] A paid WhatsApp order for 2 × Sky Gingham M at an override of Rp 250.000, Rp 20.000 discount and Rp 15.000
      JNE REG: total Rp 495.000, stock M −2 with a `sale` movement, listed in Pesanan as WhatsApp.
- [ ] The same order unpaid: reserved +2, still pending after `releaseExpiredHolds()`. "Tandai sudah dibayar" → paid,
      reserved −2, stock −2. "Batalkan" instead → cancelled, reserved −2, stock unchanged.
- [ ] Ordering more than is available is refused with the set, size and available count in the message.
- [ ] `/pesanan/label?n=<one>` downloads a 1-page PDF with MediaBox 283.5 × 425.2. Three ticked orders → one 3-page
      PDF in the ticked order.
- [ ] An order with 9 items shows 6 lines, "+3 lainnya" and the total pcs, with no text outside its box.
- [ ] Side by side with the template PDF, all sections are in the same places. Your test print on the thermal
      printer is legible and at actual size.
- [ ] A Shopee order with phone `******47` saves without a CRM customer and prints the phone as typed.

---

## D. Live shipping rates (RajaOngkir)

RajaOngkir is now run by Komerce: `https://rajaongkir.komerce.id/api/v1/`. We use `GET
destination/domestic-destination` (search) and `POST calculate/domestic-cost` (origin, destination, weight in
grams, courier codes). There is no account yet, so everything is built against a **mock**, and it goes live as soon
as `RAJAONGKIR_API_KEY` is set. The free Starter plan allows **100 rate checks per day**, which is why rates are
cached.

### Behaviour

1. **Destination search.** "Kecamatan atau kode pos" is one search field (ARIA combobox, 300 ms debounce, ≥ 3
   characters). Picking a result fills kecamatan, kota, provinsi and kode pos, and a hidden `destinationId`.
   - It is used in the store checkout (step 1) and in the manual order form.
   - The four address fields stay as plain text fields underneath, so the form still submits **without JS**. The
     server then resolves `destinationId` by searching the postal code and taking the result whose zip and
     kecamatan match. When nothing matches, it shows "Alamat ini belum kami temukan, pilih kecamatan dari daftar."
2. **Options** for a destination and weight:
   - **GoSend Same Day**, a flat Rp 25.000, first when the city is Bandung/Bandung Barat/Cimahi (today's rule).
   - Then every service of the **curated couriers**, cheapest first: JNE, J&T, SiCepat, AnterAja, POS, Ninja, Lion
     Parcel, ID Express. The list is one constant.
   - Each option: courier + service ("JNE REG"), ETA ("Estimasi tiba 2–3 hari") and rate.
   - The store shows the 5 cheapest, then "Tampilkan semua kurir ({n})".
3. **Weight** = Σ (set weight × qty) + 100 g packaging, rounded **up to whole kg** (couriers bill per kg).
4. **Cache:** a `shipping_cache` table (key = `{origin}:{destination}:{kg}`, options jsonb, fetchedAt), valid for 24
   hours. Destination searches are cached the same way for 7 days. Only cache misses hit RajaOngkir.
5. **Fallback, so checkout never blocks:** no key in development → a deterministic mock (rates from courier × kg).
   No key in production, an API error, a timeout (5 s) or an exhausted quota → today's flat rates (SiCepat
   Rp 22.000, JNE Rp 18.000, J&T Rp 17.000) plus GoSend, and a server log line.
6. **The price can't be tampered with:**
   - The checkout saves courier + service + destinationId.
   - The pay step and `createOrderFromCart` reprice server-side from the cache (or a fresh call), never from the
     form.
   - If the chosen service is no longer offered, the customer goes back to step 1 with "Layanan kurir ini sudah
     tidak tersedia, pilih yang lain."
   - The charged ongkir is the one shown on the pay step.
7. **Schema:**
   - `orders.courier` becomes text (C1);
   - `orders.destinationId` (text null);
   - `CheckoutDetails` gains `destinationId` and `courierService`;
   - `products.weightGrams` (integer, default 300);
   - the new `shipping_cache` table.
8. **Config:** `RAJAONGKIR_API_KEY` (server only). `RAJAONGKIR_ORIGIN_ID` is the destination id of the shop
   (Jl. Moch Toha, Kota Bandung), looked up once at setup and documented in `.env.example`.

### Acceptance

- [ ] With the mock, searching "40252" lists Bandung kecamatan. Picking one fills the 4 fields and shows GoSend first,
      then the curated services, cheapest first.
- [ ] A bag of 3 sets × 300 g = 1 kg after packaging → the cache key uses 1 kg. A 4th set → 2 kg.
- [ ] The same destination and kg within 24 h makes no second RajaOngkir call (counted on the mock).
- [ ] Posting the checkout form with a different fee in the request body still charges the server-side price.
- [ ] When the API fails (simulated), checkout shows the flat-rate list and an order can be placed.
- [ ] The no-JS checkout submit with a valid postal code + kecamatan resolves the destination and continues.

---

## Tech stack

Next.js 16.4 App Router · React 19.3 · Tailwind v4 with `@triplen/ui` tokens · Drizzle 0.45 + Postgres 17
(Supabase in production) · zod 4 · `node:test` via tsx · pnpm 11 + Turborepo.
**New dependencies (approved):** `pdf-lib`, `@pdf-lib/fontkit` (admin). RajaOngkir uses plain `fetch`, with no SDK.
Uploads use the `@supabase/supabase-js` already in admin.

**New env:**
- `SUPABASE_SERVICE_ROLE_KEY` (admin, server only) and a public-read Storage bucket `catalog`;
- `RAJAONGKIR_API_KEY`, `RAJAONGKIR_ORIGIN_ID` (store + admin, server only).

**Config:** admin `next.config.ts` gets `serverActions.bodySizeLimit: '6mb'`; store `next.config.ts` gets
`images.remotePatterns` for the Supabase Storage host.

## Commands

```bash
pnpm dev                              # store :3000, admin :3001
pnpm typecheck && pnpm lint && pnpm test
pnpm db:generate                      # migration from packages/db/src/schema.ts
pnpm db:migrate && pnpm db:seed
pnpm --filter @triplen/db test        # DB integration tests (real Postgres on :5433)
pnpm --filter admin test              # pure logic tests (label layout, derivations)
```

## Project structure (new or changed)

```
packages/db/src/schema.ts            collections, materials, material_movements, product_materials, partners,
                                     production_orders, shipping_cache; orders.channel/destinationId;
                                     orders.courier → text; products.weightGrams
packages/db/src/shipping.ts          RajaOngkir client (search, rates), cache, mock, flat-rate fallback (+ .test.ts)
packages/db/src/catalog.ts           visibility rule + collection-grouped listing
packages/db/src/manual-orders.ts     createManualOrder, markManualOrderPaid, cancelManualOrder (+ .test.ts)
packages/db/src/seed.ts              "Edisi musim hujan" + sample materials, partners, recipes, 2 POs
packages/ui/src/PatternSwatch.tsx    swatchStyle(value)
apps/store/components/catalog/       CollectionCard (replaces EditorialTile), ProductGrid grouping
apps/store/components/home/          CouponFan (from FanCards), EditionBanner (replaces Spotlight), EditionSets
apps/store/app/(shop)/koleksi/[slug] collection page (edition banner + its sets)
apps/store/components/checkout/      DestinationSearch (shared pattern with admin), courier options list
apps/store/app/actions/shipping.ts   searchDestinations / getShippingOptions server actions
apps/admin/app/(studio)/produk/      set/, koleksi/, bahan/, produksi/, mitra/ + tab nav
apps/admin/app/(studio)/pesanan/     baru/ (manual order), label/route.ts (PDF)
apps/admin/components/labels/        label layout + drawing, label.test.ts, black mark + QR assets
apps/admin/lib/storage.ts            upload to Supabase Storage, or the local folder in dev
```

## Code style

Follow the existing server-action pattern (`app/(studio)/produk/actions.ts`): zod at the boundary, the role check
first, one transaction with a row lock, a conditional update for state changes, and a Bahasa message the UI shows
as-is.

```ts
export async function receiveMaterial(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireStaff(STOCK_ROLES)
  const parsed = input.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ok: false, error: 'Periksa lagi isian: jumlah dan harga berupa angka.' }
  return db.transaction(async (tx) => {
    const [m] = await tx.select().from(materials).where(eq(materials.id, parsed.data.materialId)).for('update')
    if (!m) return { ok: false as const, error: 'Bahan ini tidak ditemukan.' }
    // … write material_movements row + new onHand / weighted-average cost
  })
}
```

Money is integer IDR. Only token colours are used, never hex (except swatches). There are no comments that restate
the code. Deliberate shortcuts are marked `// ponytail:` with their limit. Server components are the default.

## Testing strategy

- **Pure logic** (`node:test`, next to the source): SKU and slug generation, cut-code derivation, PO stage → step
  progress, material coverage, label text wrap/shrink/overflow, manual order totals, parcel weight → kg, option
  filtering and sorting (curated couriers, GoSend for Bandung), RajaOngkir response parsing.
- **Shipping with an injected `fetch`:** cache hit/miss counts, fallback on error/timeout/quota, and server-side
  repricing in `createOrderFromCart`.
- **DB integration** (`packages/db`, real Postgres, like `orders.test.ts`):
  - manual orders: paid, unpaid (survives `releaseExpiredHolds`), mark paid, cancel, insufficient stock;
  - material movements never go below 0, and the weighted-average cost is correct;
  - sets in a draft collection are hidden from `listProducts` and `getProductBySlug`.
- **Render checks:** curl every new route (200, no error overlay). The label route returns `application/pdf` with
  the right page count and MediaBox.
- **Manual:** compare the PDF with the template; you test-print on the thermal printer.

## Boundaries

- **Always:** role checks on every route and action; zod validation; one transaction per stock or money change;
  Bahasa copy with "kamu" (label headings excepted, by decision); typecheck + lint + tests before reporting a task
  done.
- **Ask first:** any dependency beyond `pdf-lib` + `@pdf-lib/fontkit`; schema changes not in this spec; checkout or
  payment changes beyond the shipping step in D; changing the 5 store motif filters.
- **Never:** commit secrets, the service-role key or the RajaOngkir key; trust a shipping fee from the client;
  change finished-goods stock from a PO (decision); delete sets, partners or materials that have history; edit
  `legacy/`.

## Out of scope

Automatic stock from POs · editing a saved manual order · scheduled launches · Shopee/Tokopedia API sync · courier
booking/resi APIs and tracking (RajaOngkir is used for rates only) · international shipping · admin-managed motif
filters · a live card preview in admin · admin-editable sender details.

## Open questions

All 8 earlier questions were answered on 2026-10-22 (see Decisions). Remaining, none blocking:

1. **RajaOngkir details to verify against the live API once you create the account:**
   - the auth header name: the official page shows `key`, while a third-party catalog says `x-api-key`;
   - the exact search response fields;
   - whether destination searches count toward the daily quota.

   The client keeps both behind one function so this is a one-line change.
2. **`RAJAONGKIR_ORIGIN_ID`:** looked up from the shop address at setup, once a key exists. Until then the mock uses
   a placeholder origin.
