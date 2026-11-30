# TripleN

Store and back office for **TripleN**, premium sleepwear and loungewear made in Bandung.

| App | What | Dev URL |
| --- | --- | --- |
| `apps/store` | Customer store: catalog, bag, checkout, Midtrans payment (QRIS, Virtual Account, e-wallet, card, PayLater) | http://localhost:3000 |
| `apps/admin` | TripleN Studio: orders, products & stock, CRM, leads, Marketing & Meta Ads, finance, accounting | http://localhost:3001 |

Shared packages: `packages/ui` (design tokens + components from the TripleN design system) and
`packages/db` (Drizzle schema, migrations, catalog/cart/order logic). Design specs live in
`docs/design/`; architecture decisions in `docs/adr/`.

## Run it locally

Requires Node 24+ and pnpm 11.

```bash
pnpm install
cp .env.example .env
pnpm db:dev        # Postgres 17 on :5433, no Docker (or `pnpm db:up` with Docker)
pnpm db:migrate
pnpm db:seed
pnpm dev           # store on :3000, admin on :3001
```

Without Midtrans keys the store uses a built-in **mock gateway** in development, so the whole
checkout works offline (the payment screens offer a "simulate payment" control). Without Supabase
keys the admin signs you in as a local dev owner. Neither fallback runs in production; the one exception is the static demo build (`TRIPLEN_DEMO=1`), which is honoured only while `DATABASE_URL` points at localhost.

## Commands

| | |
| --- | --- |
| `pnpm typecheck` / `pnpm lint` / `pnpm test` | all workspaces, via Turborepo |
| `pnpm db:generate` | new migration from `packages/db/src/schema.ts` |
| `pnpm db:migrate` | apply migrations |
| `pnpm db:seed` | sample catalog (re-runnable) |
| `pnpm --filter store dev` | one app only |

## Production

- **Database:** Supabase Postgres. Set `DATABASE_URL` to the transaction pooler URL (port 6543).
- **Payments:** Midtrans. Set `MIDTRANS_SERVER_KEY`, `MIDTRANS_CLIENT_KEY`, `MIDTRANS_IS_PRODUCTION=true`,
  and point the Midtrans dashboard's notification URL at `https://<store>/api/webhooks/midtrans`.
- **Admin auth:** Supabase Auth. Set `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and add
  staff rows to the `staff` table.
- **Hosting:** two Vercel projects from this repo (root directories `apps/store` and `apps/admin`).

### Before production

- Supabase Auth: **disable public sign-ups** (invite staff only, from the Supabase dashboard) and keep
  **Confirm email** on. Staff are matched to the `staff` table by confirmed email on first sign-in.
- Store: set `CRON_SECRET` and keep the Vercel cron in `apps/store/vercel.json` (`/api/cron/holds`, every
  5 minutes). Without it, stock held for unpaid orders is never released.
- Midtrans: set the notification URL to `https://<store>/api/webhooks/midtrans`, and use the production
  server key with `MIDTRANS_IS_PRODUCTION=true`. A production build refuses a sandbox setup unless
  `ALLOW_SANDBOX=1` (for a staging deploy).
- Make one real GoPay payment: the "Buka GoPay" button expects the app deeplink (`gojek://`).
- Admin: set `STORE_URL` to the live store URL in the admin project too. Product thumbnails and the
  "Salin tautan pelanggan" link are built from it, and fall back to `http://localhost:3000` when unset.
- Photo uploads: in Supabase Storage create a **public** bucket named `catalog` (file size limit 5 MB, allowed types
  jpeg/png/webp). Set `SUPABASE_SERVICE_ROLE_KEY` (Project Settings, API) on the **admin** project only, never as
  `NEXT_PUBLIC_*`, and `NEXT_PUBLIC_SUPABASE_URL` on the store project too: the store's image config reads the
  Storage host from it. Without the key, the admin refuses uploads in production.
- Vercel: the 5-minute cron needs a Pro plan (Hobby runs cron jobs at most once a day).

Sample data (prices, stock, admin figures) is placeholder until replaced; see `docs/design/HANDOFF.md`
for the list of claims and policies to confirm before launch. The previous app is kept in `legacy/`
for reference and can be deleted.
