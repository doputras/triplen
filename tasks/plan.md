# Implementation Plan: Collections, back office, live shipping, manual orders & labels

Spec: [docs/specs/2026-10-22-collections-production-labels.md](../docs/specs/2026-10-22-collections-production-labels.md)
(approved 2026-10-22). Task details, acceptance criteria and verification steps are in [todo.md](todo.md).

## Overview

The spec has four parts, built in 29 tasks over 6 phases:

| Part | What |
| --- | --- |
| **A** | Store collections: grid separator cards, home coupon fan + edition banner + edition sets, collection page |
| **B** | Admin back office: sets, collections, materials, tailors/suppliers, production orders |
| **C** | Manual orders + 100×150 mm label PDF |
| **D** | RajaOngkir live shipping in the checkout and manual orders |

The phase order puts the two technically risky pieces (label PDF fonts, RajaOngkir client) right after the schema,
so they can fail early and you can test-print a real label before the big UI work starts.

## Architecture decisions

1. **One migration up front (Task 1).** All new tables and columns land together, including the `orders.courier`
   enum → text change. Migrations are the one thing that must be sequential. After that, the store, checkout and
   admin lanes can be built in parallel without migration conflicts.
2. **Transactional logic lives in `packages/db`, next to `orders.ts`.** That covers manual orders, material
   movements and shipping quotes, with integration tests against the real dev Postgres (the `orders.test.ts`
   pattern). Admin server actions stay thin: role check, zod, call, revalidate.
3. **Shipping is split in two:**
   - `packages/db/src/shipping.ts` stays **pure**, because `CheckoutForm` (a client component) imports it. It holds
     types, the curated courier list, GoSend flat rates, flat fallback rates, `parcelKg`, sorting and RajaOngkir
     response parsing.
   - The new server-only `shipping-rates.ts` does the network, the `shipping_cache` cache, the mock and the
     fallback. `fetch` is injectable so tests run offline.
4. **The quote is fetched before the order transaction.** `createOrderFromCart` gets the quote first (network never
   runs inside a DB transaction), then re-checks the parcel kg on the locked lines. If it differs, it raises
   `courier_unavailable`, which sends the customer back to step 1.
5. **One `DestinationSearch` combobox in `@triplen/ui`.** It takes a `search(q)` function prop. The store and the
   admin each pass their own server action, so the component is written once.
6. **The label is a pure renderer.** `renderLabels(data[]) → Uint8Array` (pdf-lib + fontkit) lives in
   `apps/admin/components/labels/`. It is unit-tested without HTTP, and the route handler only loads orders and
   streams the bytes.
   - Fraunces is embedded from a **static TTF instance cut once from the repo's variable font** (fonttools), so
     nothing is downloaded and there are no variable-font subsetting bugs.
   - The black 3N mark and the Instagram QR are pre-rendered PNG assets, so no QR library is needed at runtime.
   - `outputFileTracingIncludes` makes Vercel ship these assets with the route.
7. **Store grouping is a pure function.** `groupByCollection(products, collections)` in
   `components/catalog/grouping.ts` gets a test and a new store `test` script, the same as admin's.
   `ProductGrid` calls it only in the default view (Semua + Terbaru).
8. **The home edition selection reuses the `SetBook` context**, renamed to `EditionBook`. The coupon fan, edition
   banner and edition sets row share one selected collection. The coupon card markup (shape, motion) is kept
   untouched; only its content changes.
9. **Uploads go through one helper**, `apps/admin/lib/storage.ts`: Supabase Storage with the service-role key, or
   `apps/store/public/uploads/` in dev (gitignored). It validates by magic bytes and size, uploads one file per
   server action call, and the admin `bodySizeLimit` is 6 MB.
10. **Admin CRUD pattern.** The list page, `baru/page.tsx` and `[id]/page.tsx` share one client form
    (`useActionState`) and one `actions.ts`. This copies `StockAdjustForm` + `produk/actions.ts`; there are no new
    abstractions.

## Dependency graph

```
1 Schema + migration
├── 2 Seed ───────────────────────────────┐
├── 3 Label renderer ── 4 Label download ─┼───────────────────────────── 29 Manual order actions
├── 5 Shipping rates ── 13 Checkout options ── 14 Repricing             ▲
│                        └──────────────────────────── 28 Manual order form
├── 6 Catalog visibility ─┬─ 7 swatchStyle ─┬─ 9 Grid separator cards   ▲
│                         ├─ 8 Grouping ────┘                           │
│                         └─ 10 Coupon fan + banner ─┬─ 11 Edition sets │
│                                                    └─ 12 Collection page
├── 16 Tabs + Mitra ─┬─ 17 Koleksi (+15, 6)                             │
│   15 Upload ───────┼─ 18 Bahan ── 19 Bahan movements                  │
│   20 Set rules ────┴─ 21 Set form ─┬─ 22 Photos (+15)                 │
│                                    └─ 23 Recipe (+18) ── 24 PO create ── 25 PO detail
│                                                          26 Stok panels (18, 24)
└── 27 Manual order logic ──────────────────────────────────────────────┘
```

## Phases

| Phase | Tasks | Delivers |
| --- | --- | --- |
| 1. Foundation | 1–2 | Schema, migration, seed with 3 editions, materials, partners, POs |
| 2. Risk spikes | 3–5 | Downloadable labels for existing orders; the RajaOngkir module (mock-first) |
| 3. Store: collections (A) | 6–12 | Separator cards, home coupon fan + banner + sets row, collection page |
| 4. Store: live shipping (D) | 13–14 | Destination search, live options, server-side repricing |
| 5. Admin: back office (B) | 15–26 | Sets, collections, materials, partners, POs, real Stok panels |
| 6. Admin: manual orders (C) | 27–29 | Manual order form, paid/unpaid lifecycle, channel |

### Checkpoints (human review after each)

- **CP1, after 2:** `pnpm db:migrate && pnpm db:seed` is clean twice, all existing tests pass, and the store and
  admin render as before.
- **CP2, after 5:** you open the sample label PDF (`apps/admin` dev → Pesanan → Unduh label) and **test-print it on
  your thermal printer**, and the shipping module tests pass. Layout feedback is cheapest here.
- **CP3, after 12:** home and `/koleksi` checked in the browser pane at 390 / 768 / 1440px, with 0, 1 and 3 live
  collections, plus a keyboard pass on the coupon fan.
- **CP4, after 14:** a full mock checkout (mock rates + mock Midtrans) end to end, and the fee-tampering test.
- **CP5, after 26:** the spec's B acceptance list is walked in the admin.
- **CP6, after 29:** every acceptance box in the spec is ticked, and `pnpm typecheck && pnpm lint && pnpm test` is
  green.

## Parallelization

After CP2 the work splits into three lanes with almost no shared files:

| Lane | Tasks | Area |
| --- | --- | --- |
| A | 6–12 | Store catalog/home |
| D | 13–14 | Store checkout |
| B | 15–26 | Admin |

Phase 6 needs D (13) and B's tabs (16). The shared touch points are
`packages/ui/src/index.ts` (7 adds `swatchStyle`, 13 adds `DestinationSearch`) and `apps/store/components/catalog/types.ts`
(7, 9, 10). Coordinate those, or run lanes A and D one after the other.

## Risks and mitigations

| Risk | Impact | Mitigation |
| --- | --- | --- |
| fontkit + the variable Fraunces woff2 fails or subsets badly | Med | Cut a static TTF instance with fonttools in Task 3. fonttools is **not installed** here: Task 3 asks you before a one-off `pip install fonttools brotli` in a scratch venv (fallback: Times, standard font) |
| Label assets missing on Vercel (file tracing) | Med | `outputFileTracingIncludes` for the route in Task 4. Verified with `next build` output listing the files |
| RajaOngkir unknowns (header `key` vs `x-api-key`, search fields, quota for searches) | Med | Mock built from the documented shape. Header and parsing isolated in one function each; verified when the key exists |
| Starter quota (100/day) exhausted in production | High | 24h cache per destination + kg, 7-day search cache, flat-rate fallback that never blocks checkout |
| Regression in the money path (checkout → order → payment) | High | `orders.test.ts` stays green, plus a fee-tampering test and a full mock checkout at CP4 |
| `orders.courier` enum → text migration on real data | Med | Review the generated SQL in Task 1 and test it on the local DB with existing orders before anything else |
| Grid holes after removing `grid-flow-dense` | Low | Accepted in the spec. Checked visually at CP3 |
| Supabase Storage bucket/policy not set up in production | Med | README "Before production" gets the bucket + `SUPABASE_SERVICE_ROLE_KEY` steps (Task 15). The dev fallback keeps local work unblocked |
| Scope size (29 tasks) | Med | A checkpoint after each phase; every task leaves the apps working |

## Open questions

None blocking. The two RajaOngkir items (auth header, origin id) are settled when you create the account (spec,
Open questions).
