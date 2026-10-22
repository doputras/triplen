# ADR-0001: Platform architecture for Store + Admin (CRM, Meta Ads)

**Status:** Accepted, revised 2026-10-20 after the design handoff (see "Revision 2026-10-20" below)
**Date:** 2026-10-19
**Deciders:** Owner (doputras)

> **Revision 2026-10-20.** The design handoff (`docs/design/HANDOFF.md`) settled the open questions:
> TripleN sells in **Indonesia** (Bandung, Rupiah, Bahasa Indonesia, WhatsApp as the contact channel).
> Changes to the decisions below:
> - **Payments: Midtrans** replaces Stripe. Core API for QRIS, Virtual Account (BCA/BNI/BRI/CIMB/Permata,
>   Mandiri bill) and e-wallets (GoPay/ShopeePay, OVO/DANA via QRIS), Snap redirect for card (3DS) and
>   PayLater (Kredivo/Akulaku). Orders hold stock while unpaid; the signed Midtrans notification (re-checked
>   against the status API) moves them to paid / expired / cancelled. Stripe Tax is gone; tax is PPh final
>   UMKM 0.5% on gross sales, handled in accounting (to confirm with an accountant).
> - **Accounting: in-app, not Xero/QuickBooks.** The designed Akuntansi screen has auto-posted journals,
>   a trial balance and a month-end close, and Indonesian small businesses rarely run Xero. D5 now means a
>   small double-entry journal posted automatically from sales, settlements and stock, with export for the
>   accountant. Revisit an integration (Jurnal.id / Accurate) only if an accountant asks for one.
> - **Customer accounts dropped for now.** Checkout is guest-only with WhatsApp contact and a tokenized
>   order-status link (no customer login). Supabase Auth remains for staff in admin.
> - **Local development** runs Postgres on port 5433 via Docker (`pnpm db:up`) or PGlite (`pnpm db:dev`).
> - The operating-cost table below still assumes Stripe; Midtrans fees differ per method (QRIS, VA and
>   e-wallet are much cheaper than cards) and need re-running from Midtrans's current price list.

---

## Context

3N currently ships a single Next.js app (`app/`) backed by Supabase. The plan is for the platform to run **two apps**:

1. **Store**: the public luxury storefront. It needs SEO, speed, and a custom design system (in progress).
2. **Admin dashboard**: staff-only back office covering products, inventory, orders, a **CRM** (customers, leads, pipeline, tasks), **marketing integrated with Meta Ads** (Pixel/CAPI, Lead Ads, campaign performance, audiences, catalog), and **finance & accounting tracking** (P&L, fees, COGS, expenses, payouts, tax, accounting sync).

Constraints:
- Small team, likely solo or AI-assisted, so ops burden matters more than theoretical scale.
- Small catalog: 8 products, one brand.
- Visual/UI work is frozen until the design system is done. This ADR touches structure, data and backend only.

### What exists today

| Layer | Today | Verdict |
|---|---|---|
| Framework | Next.js 16.0.1, React 19.2, App Router | ✅ Keep |
| Styling | Tailwind **3.4** + JS config (README says v4, which is wrong) | 🔁 Move to v4 when the design system lands |
| DB / Auth | Supabase Postgres + Supabase Auth, `@supabase/ssr` | ✅ Keep Supabase, 🔁 change how it's accessed |
| Schema mgmt | SQL files pasted into the SQL editor, no migrations, hand-written types | ❌ Replace |
| Data access | Mix of client-side supabase-js (account page), route handlers, RLS as the main authz | ❌ Replace |
| Cart | Client `CartContext`; guests use `localStorage` with full product objects; signed-in users use the DB | 🔁 Make the cart server-owned |
| Payments | None. Checkout collects raw card number/CVV in our own form | ❌ Replace with Stripe |
| State | Zustand holding 2 UI booleans | ✅ Fine (tiny) |
| Forms | react-hook-form + zod | ✅ Keep; share zod schemas client/server |
| Jobs / webhooks | None | ➕ Needed for Meta + Stripe |
| Tests | None | ➕ Minimal |

---

## Review findings (fix regardless of stack)

These are ordered by severity. Items 1–6 block launch.

| # | Severity | Finding | Where |
|---|---|---|---|
| 1 | 🔴 Critical | **Order API trusts client prices and totals.** Anyone can POST `total: 0.01`. The server must recompute every price from the DB. | [app/api/orders/route.ts:79](../../app/api/orders/route.ts), [:106](../../app/api/orders/route.ts) |
| 2 | 🔴 Critical | **Any signed-up customer can insert/update products** (`auth.role() = 'authenticated'`), which means anyone can change prices. | [supabase/schema.sql:137](../../supabase/schema.sql), [:141](../../supabase/schema.sql) |
| 3 | 🔴 Critical | **Every guest cart is readable and writable by everyone** (`session_id IS NOT NULL` is always true for guest carts). | [supabase/schema.sql:148-183](../../supabase/schema.sql) |
| 4 | 🔴 Critical | **All customer emails are public** through the anon key (`profiles` SELECT `USING (true)`). | [supabase/schema.sql:124](../../supabase/schema.sql) |
| 5 | 🔴 Critical | **Raw card data is collected in our own form**, which puts us in PCI scope, and nothing is ever charged. | [app/checkout/page.tsx:355](../../app/checkout/page.tsx), [:399](../../app/checkout/page.tsx) |
| 6 | 🟠 High | **Order creation isn't atomic and never touches stock.** The "rollback" deletes the order, but no DELETE policy exists on `orders`, so it silently fails and leaves orphan orders. Stock is never decremented, so overselling is possible. | [app/api/orders/route.ts:120](../../app/api/orders/route.ts) |
| 7 | 🟠 High | **Signed-in cart loses the size.** The DB item is mapped to `selected_size`, but every consumer reads `selectedSize`. | [contexts/CartContext.tsx:67](../../contexts/CartContext.tsx) |
| 8 | 🟠 High | **Schema drift.** Code queries `is_new`, `original_price` and `is_featured`, none of which exist. `getNewProducts()` and `?new=true` will error. `fix-order-policies.sql` re-creates a policy that already exists in `schema.sql`. | [lib/products.ts:56](../../lib/products.ts), [app/api/products/search/route.ts:38](../../app/api/products/search/route.ts) |
| 9 | 🟡 Medium | **Variants are JSON blobs with one stock number per product.** There's no per-size/color stock or SKU, and the Meta catalog needs per-variant items. | [supabase/schema.sql:28-30](../../supabase/schema.sql) |
| 10 | 🟡 Medium | **Money is handled as JS floats**, with tax (8%) and shipping hardcoded in the client. | [app/checkout/page.tsx:80](../../app/checkout/page.tsx) |
| 11 | 🟡 Medium | **Search interpolates user input into a PostgREST `.or()` filter string** (filter injection). Harmless on public products, dangerous if copied into admin. | [app/api/products/search/route.ts:20](../../app/api/products/search/route.ts) |
| 12 | 🟡 Perf | **Middleware calls `auth.getUser()` on every request**, public pages included, adding a network round trip per page view. Catalog reads use the cookie client, so every product page renders dynamically and can't be cached. | [lib/supabase/middleware.ts:36](../../lib/supabase/middleware.ts), [lib/products.ts](../../lib/products.ts) |
| 13 | 🟢 Low | Guest `localStorage` cart stores full product objects (stale prices) and isn't merged on login. No guest checkout (RLS requires `user_id`). | [contexts/CartContext.tsx:157](../../contexts/CartContext.tsx) |
| 14 | 🟢 Low | Dead links: `/account/edit`, `/orders/[id]`, `/auth/reset-password`. README references files that don't exist (`SUPABASE_SETUP.md`, `.env.local.example`). `ALTER DATABASE … app.jwt_secret` is a leftover that should be removed. | [supabase/schema.sql:5](../../supabase/schema.sql) |
| 15 | 🟢 Low | Next 16 renamed `middleware.ts` to `proxy.ts`; the old name is deprecated. | [middleware.ts](../../middleware.ts) |

**Root cause of 2, 3, 4 and 6:** RLS is being used as the *primary* authorization layer, and it's easy to get subtly wrong. Decision D3 below removes that failure mode.

---

## Decision

**Keep Next.js and Supabase. Restructure into a monorepo with two Next.js apps that share a design-system package and a typed DB package. Stripe owns payments. Inngest owns background jobs and webhooks. All DB access is server-side.**

```
triplen/
├─ apps/
│  ├─ store/     Next.js 16: storefront, cart, checkout, Stripe webhook, Meta Pixel
│  └─ admin/     Next.js 16: back office, CRM, marketing, Meta webhooks, Inngest jobs
├─ packages/
│  ├─ ui/        design system: Tailwind v4 @theme tokens + components (headless primitives)
│  └─ db/        Drizzle schema + migrations + typed queries + domain logic (pricing, orders, stock)
├─ turbo.json
└─ pnpm-workspace.yaml
```

> ponytail: just 2 packages. A `packages/meta` or `packages/config` only gets created when a second app actually needs the code.

### Stack

| Concern | Choice | Why |
|---|---|---|
| Monorepo | **pnpm workspaces + Turborepo** | Two apps share UI and DB code. Turborepo gets free remote caching on Vercel. pnpm's strict deps prevent phantom imports across packages. |
| Apps | **Next.js 16 (App Router) ×2** | One mental model. Server Actions plus Route Handlers cover forms, webhooks and APIs without a separate backend. Cache Components / ISR for the catalog. |
| Database | **Supabase Postgres** (Pro plan in prod) | Managed Postgres with backups, plus Auth, Storage and pooling in one bill. The CRM, orders and ad data live in **one DB**, so attribution and LTV are SQL joins rather than sync jobs. |
| Data access | **Drizzle ORM** over the Supabase pooler, server-only | Typed schema shared by both apps, real transactions (order + stock + items), SQL migrations in git, and complex CRM/reporting queries that PostgREST can't express cleanly. |
| Migrations | **drizzle-kit** → SQL files in `packages/db/migrations` | Replaces copy-pasting into the SQL editor. Types come from the schema, so they can't drift. |
| Auth | **Supabase Auth** for customers and staff | Already integrated. Staff get `role` in `app_metadata` (only settable by the service role), and admin requires **MFA (TOTP)**. |
| Payments | **Stripe**: Payment Element (or Embedded Checkout) + webhooks + Stripe Tax | Removes PCI scope. The order is created from the webhook, which is the source of truth. Amounts are integer cents. |
| Jobs / webhooks | **Inngest** (functions served from `apps/admin`) | Retries, idempotency, cron, throttling for Meta API rate limits, and fan-out. Code lives in the same repo and language. |
| Accounting | **Xero** (or **QuickBooks Online** if US-based) via API, as the book of record | The general ledger, bank reconciliation, statutory reports and tax filing stay in software your accountant already uses. Admin owns operational finance (see D5). |
| Email | **Resend + React Email** | Transactional emails (order confirmation, shipping, password) with templates that use the design system. |
| Files | **Supabase Storage** + `next/image` `remotePatterns` | Product images uploaded via admin. Replaces Unsplash URLs and `unoptimized`. |
| Search | **Postgres full-text** (`tsvector` + GIN). `pg_trgm` for CRM contact search | Native. No Algolia for 8 products. |
| Styling | **Tailwind v4** (CSS-first `@theme`) in `packages/ui` | Design tokens become CSS variables, and both apps consume one token source. |
| UI primitives | **Radix UI / Base UI** (headless, accessible) styled with your tokens | The design system owns the look; primitives handle a11y and focus management. |
| Admin data UI | **TanStack Table** (grids), **Recharts** (charts), **dnd-kit** (pipeline kanban) | Add each when its screen gets built. |
| Forms | react-hook-form + zod (keep) | zod schemas are shared between client and server action. |
| Errors | **Sentry** (both apps) | Webhooks and jobs fail silently without it. |
| Tests | **Vitest** for `packages/db` money/stock logic, **Playwright** for one checkout e2e | Only the paths that lose money. |
| Hosting | **Vercel**: 2 projects from 1 repo (`3n.com`, `admin.3n.com`) | Separate domains mean separate cookies and separate env vars. The service-role / DB URL with admin rights never exists in the store's runtime. |

### Sub-decisions

**D1: Two apps in one monorepo** (not one app with `/admin`, not two repos)
- One app with an `/admin` route group is the simplest option. It's rejected because staff and customers would share one runtime, one cookie domain and one set of secrets, and a store deploy would redeploy admin. Admin also carries heavy deps (grids, charts, Meta SDK calls) and different security needs (MFA, IP allowlisting later).
- Two repos are rejected because the design system and schema would need publishing and versioning, which is pure overhead for one team.

**D2: Custom commerce on Supabase + Stripe** (not Medusa, not Shopify)

| | Custom (Supabase + Stripe) ✅ | Medusa v2 | Shopify headless |
|---|---|---|---|
| Ops | 1 DB, serverless | + Node server + Redis + its own DB | None (SaaS) |
| Cost | ~$45/mo + Stripe fees | + server hosting | $39–399/mo + fees |
| CRM ↔ orders | Same DB, so joins | Two backends unless CRM is built as Medusa modules | Sync via webhooks into own DB |
| Design freedom | Total | Total (store); admin UI is Medusa's | Store yes; checkout is Shopify's |
| Commerce features | Build: variants, stock, discounts, returns | Built-in | Built-in, best-in-class |
| Meta integration | Build (see below) | Build | Native app, but its Pixel doesn't cover headless storefronts |

The catalog is tiny and single-region, and Stripe takes the hard parts (payments, tax, PCI). The differentiator is the **CRM + Meta loop**, and that's far easier when leads, customers, orders and ad spend all sit in one Postgres.
**Revisit (switch to Medusa)** when any of these show up: multi-currency/multi-region pricing, complex promotions (bundles, BOGO, gift cards), high-volume returns/exchanges, or B2B/wholesale.

**D3: All DB access server-side; RLS as a backstop, not the authz layer**
- The browser never queries tables. The anon key is used only by Supabase Auth for sessions.
- Every table keeps RLS **enabled with no anon/authenticated policies** (deny-all), so a leaked anon key reads nothing.
- Authz lives in a small set of functions in `packages/db`: `requireCustomer()`, `requireStaff('marketing')`, and queries that take the user id as a parameter. This is easier to review and test than SQL policies, and it fixes findings 2–4 by construction.

**D4: Inngest for jobs**, rather than Supabase cron + queues + Edge Functions
- Edge Functions run on Deno, so they can't cleanly import `packages/db`.
- Meta requires fast webhook acks with async processing, retries, and rate-limit throttling, and Inngest does all three in TypeScript next to the code.
- **Revisit:** the free tier **pauses** at 50k executions/mo, which we'd reach at roughly 1,500 orders/mo. Upgrade to Pro ($99/mo) before then, or compare Trigger.dev.

**D5: Finance tracking in admin, books in Xero/QuickBooks** (not an in-house general ledger)
- **Admin owns operational and management finance:** a live P&L, contribution margin per order/product/campaign, Stripe fees/refunds/disputes, payout breakdowns, COGS, expenses with receipts, sales tax collected, and unit economics (CAC, LTV, payback, MER). These numbers depend on data only we have (orders, variant costs, ad spend, attribution), so they belong next to it.
- **The accounting software owns financial accounting:** double-entry ledger, bank feeds and bank reconciliation, balance sheet, VAT/GST/sales-tax filing, payroll, and accountant access.
- **The bridge is payout-based journals.** For each Stripe payout, one journal splits the deposit into gross sales, discounts, tax, refunds, fees and disputes, so the bank line in Xero reconciles with one click (the A2X pattern). Expenses entered in admin go across as bills with the receipt attached.
- **Build order:** monthly CSV/journal export first, then API sync once manual import gets painful.
- **Costing method:** weighted average cost (WAC) per variant, updated on each stock receipt with landed costs (freight and duties) allocated across it. The cost is snapshotted onto each order line, so COGS is exact and immutable. Move to FIFO only if your accountant or tax rules require it.
- **Period close:** a month can be locked. After that, changes post as adjustments in the open period, and the locked month never changes after it has been synced.
- Building a general ledger would mean re-implementing accounting rules, audit trails and tax logic that Xero/QBO already have. That's rejected; revisit only if accounting software stops fitting (multi-entity, deep custom revenue recognition).

---

## System diagram

```mermaid
flowchart LR
  subgraph Customer
    B[Browser<br/>Meta Pixel + _fbp/_fbc]
  end
  subgraph Vercel
    S[apps/store<br/>Next.js]
    A[apps/admin<br/>Next.js + Inngest fns]
  end
  subgraph Supabase
    DB[(Postgres<br/>commerce + CRM + ads)]
    AU[Auth]
    ST[Storage]
  end
  STRIPE[Stripe]
  META[Meta<br/>CAPI · Graph · Marketing API]
  ING[Inngest]
  RS[Resend]
  ACC[Xero / QuickBooks]

  B --> S
  S -- Drizzle --> DB
  A -- Drizzle --> DB
  S & A --> AU
  A --> ST
  S -- PaymentIntent --> STRIPE
  STRIPE -- webhook --> S
  S -- order/paid event --> ING
  META -- leadgen webhook --> A
  A -- enqueue --> ING
  ING -- run fn --> A
  A -- CAPI / insights / audiences --> META
  META -- pulls catalog feed --> S
  A & S --> RS
  STRIPE -- balance txns / payouts --> A
  A -- payout journals + bills --> ACC
```

---

## Meta Ads integration design

| Capability | How | Lives in |
|---|---|---|
| **Pixel + Conversions API** | Pixel fires browser events (PageView, ViewContent, AddToCart, InitiateCheckout). **Purchase** is sent server-side from the Stripe webhook through CAPI. Each pair shares an `event_id` so Meta dedupes. `fbclid`, `_fbc`, `_fbp` and UTMs are captured on first visit and stored on cart, order and lead. PII is SHA-256 hashed. | store (pixel), admin/Inngest (CAPI) |
| **Lead Ads → CRM** | Page `leadgen` webhook goes to `admin/api/webhooks/meta`. Verify `X-Hub-Signature-256`, ack within ms, and enqueue. An Inngest fn fetches the lead from the Graph API and upserts **contact + lead** with campaign/adset/ad ids. | admin |
| **Website leads** | Contact, newsletter and "notify me" forms go through a server action, then a contact + lead row, plus a CAPI `Lead` event. | store → admin jobs |
| **CRM → Meta feedback** | When a lead changes stage (qualified, converted), send it to CAPI for CRM ("Conversion Leads"). This lets Meta optimize for *quality* leads, not form fills. | admin/Inngest |
| **Campaign performance** | Cron (hourly/daily) pulls campaigns, adsets, ads and daily insights (spend, impressions, clicks, actions) into `ad_*` tables. Dashboard shows CPL, CAC and **ROAS joined against real orders**, not Meta's attributed revenue. | admin/Inngest |
| **Custom Audiences** | CRM segments (buyers, high-LTV, lapsed) are hashed and synced to Meta audiences for retargeting and lookalikes. Only consented contacts are included. | admin/Inngest |
| **Catalog (Advantage+ catalog ads)** | Store serves `/feeds/meta.csv` with one row per **variant** (`item_group_id` = product). Meta pulls it on a schedule. No API push needed. | store |
| **Compliance** | Consent banner gates Pixel and audience sync. Consent is stored per contact. Meta data-deletion callback endpoint. | both |

**Access:** a Meta Business **System User** token (long-lived) with `ads_read`, `ads_management`, `leads_retrieval`, `pages_manage_metadata`, `pages_show_list` and `business_management`. ⚠️ **Meta App Review can take weeks, so start it in Phase 1**, not when Phase 4 begins.

---

## Data model outline (no code yet)

**Commerce:** `products` → `product_variants` (sku, color, size, price_cents override, stock), `product_images`, `carts` (cookie id for guests, user_id for signed-in, merged on login) → `cart_items` (variant_id), `orders` (contact_id, nullable user_id for guest checkout, stripe ids, money in cents, attribution snapshot) → `order_items` (price snapshot), `inventory_movements`, `discounts`.

**CRM:** `contacts` (one person, whether lead or customer, unique on normalized email/phone), `leads` (source, status, pipeline stage, owner, attribution), `pipelines` / `stages`, `activities` (timeline: notes, emails, calls, status changes), `tasks`, `tags`, `segments` (saved filters), `consents`, `touches` (utm_*, fbclid, fbc, fbp, landing page, first/last).

**Marketing:** `ad_accounts`, `ad_campaigns`, `ad_sets`, `ads`, `ad_insights_daily`, `meta_events` (outbox log for CAPI: event_id, payload, status), `audiences` / `audience_syncs`.

**Finance:** `stripe_balance_transactions` (mirror of Stripe: type, gross/fee/net in cents, currency, fx rate, order_id, payout_id), `payouts`, `suppliers`, `purchase_orders` → `stock_receipts` (unit cost + allocated landed cost, which drives WAC), `order_items.unit_cost_cents` snapshot, `shipments.label_cost_cents`, `expenses` (vendor, category, amount, tax, date, receipt file, recurring rule, paid via), `account_mappings` (category → Xero/QBO account code), `accounting_periods` (open/locked), `accounting_syncs` (payout/period, status, external id, error). Ad spend comes from `ad_insights_daily`, which already exists.

**Staff:** `staff` (user_id, role: owner/admin/marketing/sales/support/fulfillment/finance/accountant [read-only + export]), `audit_log`. Finance screens require the owner, finance or accountant role.

---

## Consequences

**Easier**
- Attribution and LTV become one SQL query: lead → contact → orders → campaign spend.
- Schema changes are migrations in git, and types follow automatically. Both apps stay in sync.
- The store can be mostly static (catalog cached, invalidated by admin through a revalidate endpoint), which is faster than today's fully dynamic pages.
- PCI scope is gone, and price tampering is impossible because the server prices everything.

**Harder**
- We own commerce logic (variants, stock reservation, discounts, refunds). These need tests in `packages/db`.
- Cross-app cache invalidation: admin product edits must call `store/api/revalidate` (secret + tag).
- More vendors to manage: Vercel, Supabase, Stripe, Inngest, Resend, Sentry, Meta.

**Revisit**
- Medusa, if the D2 triggers appear.
- Dedicated search, if the catalog grows past a few thousand SKUs or needs merchandising.
- Supabase Realtime for live lead notifications in admin, once polling feels slow.

---

## Operating cost (list prices checked 2026-10-19, USD, US Stripe account)

Assumptions: AOV $250, ~1% conversion, and 70% of visitors land on the home page (23.6 MB hero video).

| Monthly | Launch | Growth | Scale |
|---|---|---|---|
| Visitors / orders / leads | 5k / 40 / 200 | 40k / 400 / 1.5k | 200k / 2,000 / 6k |
| Revenue | $10k | $100k | $500k |
| Vercel Pro (1 seat → 2 at scale) | $20 | $20 | $40 |
| Supabase Pro (Micro → Small → Medium) | $25 | $30 | $75 |
| Inngest (3.5k → 14k → 54k executions) | $0 | $0 | $99 |
| Resend (420 → 3.7k → 17k emails) | $0 | $20 | $20 |
| Sentry (Developer free → Team) | $0 | $0 | $29 |
| Domain | ~$2 | ~$2 | ~$2 |
| **Infrastructure** | **~$47** | **~$72** | **~$265** |
| Stripe (2.9% + 30¢ + $0.50 Stripe Tax) | $322 | $3,220 | $16,100 |
| **Total** | **~$369 (3.7%)** | **~$3,292 (3.3%)** | **~$16,365 (3.3%)** |

- **Hero video risk:** at Scale, the current 23.6 MB video pushes Vercel bandwidth to ~3.6 TB/mo. That's **+$389/mo**, more than all other infrastructure combined. Compressed to ~3 MB, it stays inside the included 1 TB.
- **The ~$47 is a floor.** Vercel Hobby forbids commercial use, and Supabase Free pauses inactive projects and has no backups.
- **Excluded:** accounting software (Xero/QuickBooks; plan and price vary by country), Meta ad spend, disputes ($15 each), international cards (+1.5%), currency conversion (+1%), marketing email (Resend Marketing from $40/mo), staff email, shipping.
- Vercel bandwidth costs more outside the US/EU, and non-US Stripe accounts have different rates (see open question 1).

---

## Roadmap (phased, nothing visual until the design system is ready)

| Phase | Scope | Touches UI? |
|---|---|---|
| **0. Security fixes** | Findings 1–4, 6, 7, 11 in the *current* app: server-side pricing, lock down RLS, drop public profiles, fix the size mapping. | No |
| **1. Foundation** | Convert to monorepo (move today's app into `apps/store` unchanged). Create `packages/db` with Drizzle and migrate the current schema into versioned migrations. Add Sentry. **Submit Meta App Review.** | No |
| **2. Commerce core** | Variants + stock, server-owned cart (guest + merge), Stripe Payment Element + webhook → transactional order, guest checkout, integer cents, Resend emails, catalog caching. | Checkout payment step only, built with the design system |
| **3. Admin + CRM** | `apps/admin` with staff auth, roles and MFA; products/inventory, orders/refunds, customers 360, leads inbox + pipeline, tasks, segments, audit log. | Yes (design system) |
| **4. Meta loop** | Pixel + CAPI with dedup, catalog feed, Lead Ads ingestion, insights sync + ROAS dashboard, audiences, CRM conversion feedback. | Dashboards |
| **5. Finance** | Stripe balance-transaction sync, payouts breakdown, variant costs + stock receipts (WAC), expenses + receipts, management P&L + contribution margin, tax-collected report, period lock, CSV/journal export, then the Xero/QBO API sync. Variant costs should be captured from Phase 2 so COGS history starts with the first order. | Yes (design system) |
| **Parallel** | Design system: tokens → `packages/ui` (Tailwind v4 `@theme`), plus two themes (store = editorial/luxury, admin = dense/utility) on the same primitives. | — |

**Design-system note:** author tokens as **CSS variables** (color, type scale, spacing, radius, motion) so they map 1:1 onto Tailwind v4 `@theme`. Keep the store and admin themes as two token sets over one component library.

---

## Open questions (these can change decisions)

1. **Which country is the business entity in, and which markets/currencies do you sell to?** This decides whether Stripe is available (otherwise a local PSP like Xendit or Midtrans, with the same hosted-payment + webhook design), the tax approach, and consent law.
2. **Where do leads actually convert:** Lead Ads instant forms, website forms, or click-to-WhatsApp/Messenger? WhatsApp would add the WhatsApp Business Platform to Phase 4.
3. **How many staff, and which roles?** This sizes the RBAC work.
4. **Is email marketing (flows, broadcasts) in scope**, or only transactional? If yes, decide between Resend Broadcasts and Klaviyo.
5. **Who keeps the books, and in which software?** Is there an accountant? Cash or accrual basis? This decides between Xero and QuickBooks and whether the API sync is worth building, or whether a monthly export is enough.
