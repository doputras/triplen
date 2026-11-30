# Tasks: Collections, back office, live shipping, manual orders & labels

Plan: [plan.md](plan.md) · Spec: [docs/specs/2026-10-22-collections-production-labels.md](../docs/specs/2026-10-22-collections-production-labels.md)

**Every task is done only when** it passes `pnpm typecheck` and `pnpm lint` for the touched workspaces, its tests
pass, and every route it touches answers 200 with no Next error overlay (`curl -s localhost:<port>/<route> | grep -i
error`). Sizes: S = 1–2 files, M = 3–5, L = 6+ (kept rare).

---

## Phase 1: Foundation

### Task 1: Schema + migration for everything (done, before SDD)
  - Do:
    - New enums: `collection_status`, `material_kind`, `material_unit`, `material_reason`, `partner_kind`,
      `po_stage`, `order_channel`.
    - New tables: `collections`, `materials`, `material_movements`, `product_materials` (partial unique index
      `(productId, size) where isMain`), `partners`, `production_orders`, `shipping_cache`.
    - New columns: `products.collectionId`, `products.weightGrams` (default 300), `orders.channel` (default
      `website`), `orders.destinationId`.
    - `orders.courier` enum → text, and drop the `courier` type.
    - `CheckoutDetails` gets optional `destinationId` and `courierService`.
    - Add the relations and exported types.
  - Acceptance:
    - The generated SQL is reviewed: courier → text without data loss, no destructive drops.
    - `pnpm db:migrate` applies on the existing dev DB with existing orders, and their courier values are
      unchanged.
    - Existing tests are still green.
  - Verify: `pnpm db:generate` → read the SQL; `pnpm db:migrate`; `pnpm typecheck`; `pnpm --filter @triplen/db test`.
  - Deps: none · Files: `packages/db/src/schema.ts`, `packages/db/migrations/0003_*.sql` + `meta/` · Size: M

### Task 2: Seed editions, materials, partners, recipes, POs (done, before SDD)
  - Do:
    - 3 editions:
      - "Edisi musim hujan": Plum Satin, Rose Paisley, Cherry Dot;
      - "Gingham klasik": Sky, Sage, Sky Long, Sage Short;
      - "Garis & polkadot": Blue Stripe and the rest.
    - Each gets a number, a mood photo from `/mood/*`, eyebrow, headline + accent and blurb, and status live.
    - Set weights.
    - Materials from today's sample panel, each with a supplier: CV Tekstil Sejahtera.
    - A tailor: Bu Euis, Cigondewah.
    - Recipes for 3 sets.
    - POs `PO-2610-03` (sewing) and `PO-2610-02` (fabric).
    - Everything upserts, so the seed is re-runnable.
  - Acceptance: `pnpm db:seed` twice → no error, no duplicates. The store home still renders.
  - Verify: run the seed twice; `psql` row counts; curl `localhost:3000/`.
  - Deps: 1 · Files: `packages/db/src/seed.ts` · Size: S

**Checkpoint 1:** migrate + seed are clean, all tests pass, and the store and admin look unchanged.

---

## Phase 2: Risk spikes (labels, shipping rates)

### Task 3: Label renderer (pure) (done, before SDD)
  - Do:
    - `pnpm --filter admin add pdf-lib @pdf-lib/fontkit`.
    - Cut a static Fraunces Regular TTF from `apps/admin/app/fonts/Fraunces-Variable.woff2` with fonttools. This
      needs a one-off `pip install fonttools brotli` in a scratch venv: **ask before installing**. Fallback: Times.
    - Make a black 3N mark PNG from `mark-night.png` (PIL) and an Instagram QR PNG
      (`instagram.com/triplen.collections`, using the store's `qrcode` from a scratch script).
    - Write `toLabelData(order)` and `renderLabels(data[]) → Uint8Array`:
      - 283.5 × 425.2 pt;
      - the template layout, plus order no. · courier service;
      - ric-rac rules, leaf sprigs, a scalloped frame bottom, and the crescent + sparkle in the footer;
      - lines ≥ 0.75 pt;
      - fit helpers: wrap, shrink 10→7 pt, max 6 item lines + "+N lainnya" + total pcs;
      - cut code `SSLL→SL` and friends;
      - the phone `62…→0…`, while masked phones print as typed.
  - Acceptance:
    - Tests cover the page count, MediaBox, a 9-item overflow, cut codes and the phone format.
    - A sample PDF is written to the scratchpad and visually matches the template's section placement.
  - Verify: `pnpm --filter admin test`; open the sample PDF next to the template.
  - Deps: none · Files: `apps/admin/components/labels/label.ts`, `label.test.ts`, `assets/` (TTF, 2 PNG), `apps/admin/package.json` · Size: M

### Task 4: Label download (single, bulk) (done, before SDD)
  - Do:
    - `GET /pesanan/label?n=…&n=…` route handler (`requireStaff(FULFILMENT_ROLES)`, ≤ 50, the order of `n`):
      - allowed: paid / packed / shipped / delivered, plus pending with channel ≠ website;
      - anything else → 400 listing the refused numbers;
      - `Content-Disposition: attachment` with the spec's file names.
    - An "Unduh label" link on the order page.
    - A checkbox column + `<form method="get" action="/pesanan/label">` in the Pesanan list.
    - `outputFileTracingIncludes` for the assets.
  - Acceptance:
    - 1 order → a 1-page PDF; 3 ticked → 3 pages in the ticked order.
    - A pending website order → 400.
    - Works with JS disabled.
  - Verify: `curl -s -D - "localhost:3001/pesanan/label?n=…"` (content-type, disposition), then count `/Type /Page`;
    `pnpm --filter admin build` lists the assets in the route's trace.
  - Deps: 1, 3 · Files: `app/(studio)/pesanan/label/route.ts`, `pesanan/page.tsx`, `pesanan/[number]/page.tsx`, `components/orders/OrdersTable.tsx`, `next.config.ts` · Size: M

### Task 5: RajaOngkir shipping module (mock-first) (done, before SDD)
  - Do: split shipping into the pure `shipping.ts` (types, `COURIERS` curated list, GoSend flat for Bandung, flat
    fallback list, `parcelKg(lines)` = Σ weight×qty + 100 g rounded up to kg, sort cheapest first, parsing of the
    cost and destination responses) and the server-only `shipping-rates.ts`:
    - `searchDestinations(q)`, cached for 7 days;
    - `quoteShipping({ destinationId, city, kg })`, cached for 24h in `shipping_cache`;
    - a deterministic mock when there is no key in dev; the flat fallback on error, timeout (5 s), quota, or no key
      in production;
    - an injectable `fetch`; the auth header in one place.
    - Document `RAJAONGKIR_API_KEY` / `RAJAONGKIR_ORIGIN_ID`.
  - Acceptance:
    - Tests: kg rounding (3×300 g → 1 kg, 4× → 2 kg); a second identical quote within 24h → 0 extra fetches;
      a fetch error → the flat list including GoSend for Bandung; the curated filter drops non-listed couriers.
    - The existing `shippingOptions(city)` keeps working (the checkout is untouched until Task 13).
  - Verify: `pnpm --filter @triplen/db test`.
  - Deps: 1 · Files: `packages/db/src/shipping.ts`, `shipping-rates.ts`, `shipping.test.ts`, `index.ts`, `.env.example` · Size: M

**Checkpoint 2 (you):** download a label from Pesanan and test-print it on the thermal printer. Layout changes
are cheapest now.

---

## Phase 3: Store collections (A)

### Task 6: Catalog visibility + collection queries (done, before SDD)
  - Do:
    - Visible = product active AND (no collection OR collection live), in `listProducts` and `getProductBySlug`.
    - `listProducts` returns `collectionId`, `weightGrams`, and the main material's swatch.
    - `listLiveCollections()`: live collections in sortOrder that have ≥ 1 visible set.
    - `getCollectionBySlug(slug)` (live only).
  - Acceptance:
    - Test: a set in a draft collection is hidden from both queries, and flipping the collection live shows it.
    - An empty live collection is not listed.
  - Verify: `pnpm --filter @triplen/db test`.
  - Deps: 1, 2 · Files: `packages/db/src/catalog.ts`, `catalog.test.ts` · Size: S

### Task 7: `swatchStyle(value)` + store swatch from the main fabric (done, before SDD)
  - Do:
    - `swatchStyle`: a named key → `SWATCHES`; `#hex` → background colour; a URL → background image (cover).
      Export it from `@triplen/ui`.
    - `StoreProduct.swatch` becomes a string (the main material's swatch ?? `products.swatch`).
    - `CatalogCard` and `FanCards` use `swatchStyle`. The motif chips stay on `SWATCHES`.
  - Acceptance: the seeded sets render the same swatches as before. A set whose main material has a hex/photo
    swatch shows it.
  - Verify: `pnpm --filter @triplen/ui typecheck && pnpm --filter store typecheck`; check the home in the browser.
  - Deps: 6 · Files: `packages/ui/src/PatternSwatch.tsx`, `packages/ui/src/index.ts`, `apps/store/components/catalog/types.ts`, `CatalogCard.tsx`, `components/home/FanCards.tsx` · Size: M

### Task 8: Grouping logic + store test script (done, before SDD)
  - Do:
    - `groupByCollection(products, collections)` → `[{ collection | null, products }]`, with live collections in
      order and the sets without a collection last.
    - Add `"test": "tsx --test \"**/*.test.ts\""` to `apps/store/package.json`.
  - Acceptance: tests for 2 collections + 1 set without a collection (order), and an empty collection (skipped).
  - Verify: `pnpm --filter store test`.
  - Deps: 6 · Files: `apps/store/components/catalog/grouping.ts`, `grouping.test.ts`, `apps/store/package.json` · Size: S

### Task 9: Collection separator cards in the grid (done, before SDD)
  - Do:
    - `CollectionCard`: today's `EditorialTile` markup filled from a collection and linking to `/koleksi/[slug]`;
      delete `EditorialTile.tsx`.
    - `ProductGrid` takes `collections`. Default view: grouped, with each card `col-start-1 col-span-2`; remove
      `grid-flow-dense`. Filter or price sort: flat, no cards.
    - The home and `/koleksi` pass the collections.
  - Acceptance:
    - Spec A acceptance: order; the cards vanish on a filter or sort; each card starts at column 1 at 390, 768 and
      1440px.
  - Verify: curl `/` and `/koleksi`; check them in the browser pane at 3 widths.
  - Deps: 7, 8 · Files: `components/catalog/CollectionCard.tsx`, `ProductGrid.tsx`, `types.ts`, `app/page.tsx`, `app/(shop)/koleksi/page.tsx` · Size: M

### Task 10: Home coupon fan + edition banner (done, before SDD)
  - Do:
    - `SetBook` → `EditionBook` (the selected collection).
    - The `FanCards` markup is unchanged; only its content changes: the collection image, "Edisi N° {number}", the
      name, and "{n} set" instead of the price.
    - New `EditionBanner` in Spotlight's place: the first 4 set photos (2 on phones) linking to their sets; the
      badge ("Edisi baru" on the newest, "Edisi N° …" on the others); the headline + accent; the blurb; "Lihat
      koleksi" (plum primary); prev/next + dots synced with the fan; `aria-live="polite"`.
    - Delete `Spotlight.tsx`.
  - Acceptance:
    - Spec A2 acceptance: picking a coupon updates the banner; the arrows move the fan, and the reverse; the radiogroup
      arrow keys work.
    - 0 live collections → no fan or banner.
  - Verify: browser pane at 390 / 1440 with keyboard only; curl `/`.
  - Deps: 6, 7 · Files: `components/home/EditionBook.tsx` (was `SetBook.tsx`), `FanCards.tsx`, `EditionBanner.tsx`, `app/page.tsx`, `components/catalog/types.ts` · Size: M

### Task 11: Home edition sets row (done, before SDD)
  - Do:
    - `EditionSets`: the collection name, "{n} set · dijual sebagai satu set lengkap", "Lihat semua", and a
      horizontal row of `CatalogCard` with quick add.
    - It replaces the home "Yang masih kamu pikirkan"; delete `components/home/RecentlyViewed.tsx`.
  - Acceptance: switching the coupon swaps the row. Quick add works. The product page's recently-viewed row is
    untouched.
  - Verify: browser pane; add a set from the row → the bag count goes up.
  - Deps: 10 · Files: `components/home/EditionSets.tsx`, `app/page.tsx` · Size: S

### Task 12: Collection page `/koleksi/[slug]` (done, before SDD)
  - Do: `EditionBanner` without controls on top, then the collection's sets (flat grid). Title = collection name.
    404 for a draft or unknown collection.
  - Acceptance: 200 for a live collection, 404 for a draft one; only that collection's visible sets are shown.
  - Verify: curl both; check in the browser pane.
  - Deps: 10 · Files: `app/(shop)/koleksi/[slug]/page.tsx`, `components/home/EditionBanner.tsx` · Size: S

**Checkpoint 3 (you):** the home and the collection pages at 390 / 768 / 1440 with 0, 1 and 3 live collections.

---

## Phase 4: Store live shipping (D)

### Task 13: Destination search + live courier options at checkout (done)
  - Do:
    - `DestinationSearch` in `@triplen/ui`: an ARIA combobox, debounced 300 ms, ≥ 3 characters, taking a
      `search(q)` prop. Picking a result fills district/city/province/postal + a hidden `destinationId`.
    - Store server actions `searchDestinations` and `getShippingOptions(destinationId, city)`; the weight comes
      from the bag.
    - `CheckoutForm` lists the options (5 cheapest + "Tampilkan semua kurir (n)").
    - `saveCheckout` accepts a courier code + `courierService` + `destinationId`.
  - Acceptance: with the mock, searching "40252" lists Bandung kecamatan; picking one shows GoSend first, then the
    curated services cheapest first; the step saves.
  - Verify: browser pane with the mock; `pnpm --filter store typecheck lint`.
  - Deps: 5 · Files: `packages/ui/src/DestinationSearch.tsx` (+ `index.ts`), `apps/store/app/actions/shipping.ts`, `app/actions/checkout.ts`, `components/checkout/CheckoutForm.tsx` · Size: M

### Task 14: Server-side repricing + no-JS fallback (done)
  - Do:
    - `createOrderFromCart` quotes before the transaction, re-checks kg on the locked lines, and stores
      `courier`, `courierService` and `destinationId`.
    - The pay page and `Recap` read the quote server-side.
    - An unknown service → back to step 1 with the spec message.
    - No-JS submit: resolve `destinationId` from postal code + kecamatan.
    - Update `orders.test.ts` and add a tamper test.
  - Acceptance:
    - A fee posted from the client is ignored.
    - An API failure → flat rates and the order still places.
    - The no-JS submit continues.
    - The existing order/payment tests stay green.
  - Verify: `pnpm --filter @triplen/db test`; a full mock checkout in the browser pane.
  - Deps: 13 · Files: `packages/db/src/orders.ts`, `orders.test.ts`, `apps/store/app/(checkout)/checkout/bayar/page.tsx`, `components/checkout/Recap.tsx`, `app/actions/checkout.ts` · Size: M

**Checkpoint 4 (you):** a full checkout on mock rates + mock payment.

---

## Phase 5: Admin back office (B)

### Task 15: Image upload helper (done)
  - Do:
    - `uploadImage(file, folder) → url`: jpg/png/webp by magic bytes, ≤ 5 MB. Supabase Storage bucket `catalog` via
      `SUPABASE_SERVICE_ROLE_KEY`, else in dev `apps/store/public/uploads/`; production without config throws.
    - Admin `bodySizeLimit: '6mb'`; store `remotePatterns` for the Supabase host.
    - `.env.example`, `.gitignore`, and the README production steps.
  - Acceptance: tests for the magic-byte check and the size limit. A dev upload lands in `/uploads/` and is served
    by the store.
  - Verify: `pnpm --filter admin test`; `curl localhost:3000/uploads/<file>`.
  - Deps: none · Files: `apps/admin/lib/storage.ts`, `storage.test.ts`, `apps/admin/next.config.ts`, `apps/store/next.config.ts`, `.env.example` (+ `.gitignore`, README) · Size: M

### Task 16: Produk tabs + Mitra (tailors & suppliers) (done)
  - Do:
    - `ProdukTabs` (Stok / Set / Koleksi / Bahan / Produksi / Mitra) on every `/produk/*` page.
    - Mitra: the list grouped by kind with a `wa.me` link and counts; create; edit; deactivate.
    - `STOCK_ROLES` everywhere.
  - Acceptance: create a tailor and a supplier, edit one, deactivate one (it's hidden from pickers but kept). A
    non-stock role is denied.
  - Verify: curl the routes; check in the browser pane.
  - Deps: 1 · Files: `components/inventory/ProdukTabs.tsx`, `app/(studio)/produk/page.tsx`, `produk/mitra/page.tsx`, `mitra/[id]/page.tsx` + `mitra/baru/page.tsx`, `mitra/actions.ts`, `components/inventory/PartnerForm.tsx` · Size: L (small files)

### Task 17: Koleksi admin (done)
  - Do: the list (name, status pill, number of sets, order); a form with all the collection fields + banner upload;
    status draft/live; Urutan. New collections get min sortOrder − 1. The edit page lists the collection's sets.
    Revalidate the store paths.
  - Acceptance: create a draft collection → it's not on the store; switch it live → the coupon + separator appear
    without a deploy.
  - Verify: browser pane on admin + store.
  - Deps: 6, 15, 16 · Files: `produk/koleksi/page.tsx`, `koleksi/[id]/page.tsx` + `baru/page.tsx`, `koleksi/actions.ts`, `components/inventory/CollectionForm.tsx` · Size: M

### Task 18: Bahan list + form (done)
  - Do:
    - The form: name, kind, unit, swatch (key / hex / photo upload), reorder threshold, supplier, note.
    - The list: swatch, on hand, "cukup ±N set", level bar, menipis badge.
    - `materials.ts` helpers `coverageSets()` and `level()`, with tests.
  - Acceptance: the helpers' tests match the spec formulas. The seeded materials list with coverage.
  - Verify: `pnpm --filter admin test`; check in the browser pane.
  - Deps: 15, 16 · Files: `produk/bahan/page.tsx`, `bahan/[id]/page.tsx` + `baru/page.tsx`, `bahan/actions.ts`, `components/inventory/MaterialForm.tsx`, `components/inventory/materials.ts` (+ test) · Size: L

### Task 19: Bahan movements (done)
  - Do:
    - `packages/db/src/materials.ts` `moveMaterial(tx-safe)`:
      - purchase updates the weighted-average cost;
      - production is linked to a PO + tailor;
      - adjustment is ±, not 0;
      - stock never goes below 0 (row lock + check);
      - with tests.
    - The admin forms "Terima bahan" / "Kirim ke penjahit" / "Stok opname" and the movement history.
  - Acceptance: 10 m @25.000 + 50 m @30.000 → 60 m, Rp 29.167. Sending 70 m out of 60 is refused.
  - Verify: `pnpm --filter @triplen/db test`; check in the browser pane.
  - Deps: 18 · Files: `packages/db/src/materials.ts`, `materials.test.ts`, `apps/admin/app/(studio)/produk/bahan/actions.ts`, `components/inventory/MaterialMovementForm.tsx`, `bahan/[id]/page.tsx` · Size: M

### Task 20: Set rules (pure) (done)
  - Do: `slugify`, `skuCode(name)` (Sky Gingham → SKYG), `cutFrom(sleeve, legs | dress)` → cutLine / inside / cut
    code, `nextNumber(existing)`, and `canRemoveSize(variant)`.
  - Acceptance: tests for each, including the 5 cut combinations matching the seed's existing strings.
  - Verify: `pnpm --filter admin test`.
  - Deps: none · Files: `components/inventory/catalog-rules.ts`, `catalog-rules.test.ts` · Size: S

### Task 21: Set form (create/edit, sizes, status) (done)
  - Do:
    - The list (photo, N°, name, collection, status, price).
    - The form with every B1 field except photos/recipe.
    - Creating makes the variants (stock 0, SKU `TN-{kode}-{cut}-{size}`). Removing a size is refused when it has
      stock, holds or history.
    - Draf / Aktif / Diarsipkan; Aktif needs ≥ 1 photo and ≥ 1 size.
  - Acceptance: create a draft set with sizes M–XL → 3 variants with SKUs. Removing L with stock → a Bahasa error.
    Aktif without a photo is refused.
  - Verify: check in the browser pane; check the variants in the DB.
  - Deps: 16, 20 · Files: `produk/set/page.tsx`, `set/[id]/page.tsx` + `baru/page.tsx`, `set/actions.ts`, `components/inventory/SetForm.tsx` · Size: M

### Task 22: Set photos (done)
  - Do: upload one at a time (1–6), reorder with up/down, remove. The first photo is the main one.
  - Acceptance: upload 2, swap their order → the store card shows the new first photo. A 7th is refused.
  - Verify: check in the browser pane on admin + store.
  - Deps: 15, 21 · Files: `components/inventory/SetPhotos.tsx`, `set/actions.ts` · Size: S

### Task 23: Set recipe editor (done)
  - Do: one row per material, one quantity per offered size, the unit shown, one "kain utama" row (enforced by the
    partial index). Saved as `product_materials`.
  - Acceptance: save 2 materials across M–XL. Marking a second main row moves the main flag. The store swatch
    follows the main fabric.
  - Verify: check in the browser pane; store card swatch.
  - Deps: 18, 21 · Files: `components/inventory/RecipeEditor.tsx`, `set/actions.ts`, `set/[id]/page.tsx` · Size: S

### Task 24: Produksi: create + list (done)
  - Do:
    - The PO form: set, tailor, qty per offered size, fee per piece, due date, note.
    - `PO-YYMM-NN` numbering (retry on unique).
    - The list with the stage bar.
    - `production.ts` helpers `stageProgress()`, `poNumber()`, `materialNeeds(qty, recipe)`, with tests.
  - Acceptance: tests (20 M + 20 L with M 2.4 / L 2.6 → 100 m). The created PO appears in the list.
  - Verify: `pnpm --filter admin test`; check in the browser pane.
  - Deps: 16, 21, 23 · Files: `produk/produksi/page.tsx`, `produksi/baru/page.tsx`, `produksi/actions.ts`, `components/inventory/ProductionOrderForm.tsx`, `components/inventory/production.ts` (+ test) · Size: L

### Task 25: Produksi: detail + stages (done)
  - Do:
    - "Lanjut ke {tahap}" as a conditional update on the current stage, and "Batalkan PO".
    - The materials-needed table vs on hand, with shortfalls in red.
    - A done PO shows the "Catat barang masuk" link; there is no stock change.
  - Acceptance: a double click moves the stage once. Done leaves `product_variants.stock` unchanged.
  - Verify: check in the browser pane; check stock in the DB.
  - Deps: 24 · Files: `produk/produksi/[number]/page.tsx`, `produksi/actions.ts` · Size: S

### Task 26: Stok page real panels (done)
  - Do:
    - "Sedang dijahit" KPI = Σ qty of POs in fabric..qc.
    - "Produksi berjalan" = open POs.
    - "Bahan baku & trim" = real materials, menipis first, with the "1 set ≈ X m kain" subtitle.
    - Remove the sample data that's no longer used.
  - Acceptance: no "Data contoh" label on those three. The numbers match the seed.
  - Verify: curl `/produk`; check in the browser pane.
  - Deps: 18, 24 · Files: `app/(studio)/produk/page.tsx`, `produk/data.ts`, `produk/sample-data.ts`, `components/inventory/ProductionPanels.tsx` · Size: M

**Checkpoint 5 (you):** walk the spec's B acceptance list in the admin.

---

## Phase 6: Manual orders (C)

### Task 27: Manual order logic (done)
  - Do:
    - `createManualOrder` (one transaction):
      - lock + check stock;
      - the override prices and the discount;
      - paid → sale movements; unpaid → reserve with no expiry;
      - the customer only when the phone is a valid mobile;
      - masked phones are allowed for Shopee/Tokopedia.
    - `markManualOrderPaid`, `cancelManualOrder`.
  - Acceptance: the spec C acceptance numbers (Rp 495.000 total; reserve/release/sale effects; survives
    `releaseExpiredHolds`; insufficient stock message data).
  - Verify: `pnpm --filter @triplen/db test`.
  - Deps: 1 · Files: `packages/db/src/manual-orders.ts`, `manual-orders.test.ts`, `index.ts` · Size: S

### Task 28: Pesanan manual form (done)
  - Do:
    - `/pesanan/baru` (`FULFILMENT_ROLES`) with:
      - channel;
      - recipient (`DestinationSearch` via an admin server action);
      - item rows with available stock and an editable price;
      - discount;
      - live options or "Lainnya" (name/service/fee typed by hand);
      - payment method + paid/unpaid.
    - On success, redirect to the order page.
    - A "Pesanan manual" button in the Pesanan header.
  - Acceptance: create a paid WhatsApp order and an unpaid COD order. Both show in Pesanan, and the label downloads.
  - Verify: check in the browser pane; curl the label.
  - Deps: 5, 13, 27 · Files: `app/(studio)/pesanan/baru/page.tsx`, `components/orders/ManualOrderForm.tsx`, `pesanan/actions.ts`, `app/(studio)/pesanan/page.tsx` · Size: M

### Task 29: Manual order lifecycle + channel (done)
  - Do:
    - On pending manual orders: "Tandai sudah dibayar" and "Batalkan".
    - A channel label in the list and the detail.
    - "Salin tautan pelanggan" hidden for manual orders.
  - Acceptance: mark paid → status paid, reserved −qty, stock −qty. Cancel → reserved released. A website pending
    order shows neither button.
  - Verify: check in the browser pane; check stock in the DB.
  - Deps: 4, 27 · Files: `components/orders/OrderActions.tsx`, `components/orders/status.ts`, `components/orders/OrdersTable.tsx`, `pesanan/[number]/page.tsx`, `pesanan/actions.ts` · Size: M

**Checkpoint 6 (complete):** every acceptance box in the spec is ticked; `pnpm typecheck && pnpm lint && pnpm test`
is green; you test-print a manual order's label.
