# TripleN build brief (shared by all implementation agents)

You are one of several agents building the TripleN store and admin in parallel in **one checkout**
(`C:\projects\triplen`). Read this whole file before touching anything.

## Sources of truth

- **Screens:** `docs/design/screens/store/*.dc.html` and `docs/design/screens/admin/*.dc.html`.
  These are design specs, not runnable code. `docs/design/HANDOFF.md` explains the template syntax
  (`{{ x }}` = value computed in `renderVals()` at the bottom of the file, `<sc-for>` loop, `<sc-if>`
  conditional, `onClick="{{ fn }}"` handler, `this.setState` local UI state). Match layout, spacing,
  copy (Bahasa Indonesia, verbatim), states and interactions exactly. Read the whole file, including
  the `renderVals()` script: it holds the real copy, data and behaviour.
- **Brand rules:** `docs/design/system/BRAND.md`. Tokens: `docs/design/tokens.json`.
- **Design-system component reference:** `docs/design/system/bundle.js`, `bundle.css`, `index.d.ts`.
- **Architecture:** `docs/adr/0001-platform-architecture.md`. Where it conflicts with the handoff, the
  handoff wins: this is an **Indonesian** store (IDR, Bahasa, WhatsApp contact, **Midtrans** payments),
  not Stripe/USD.

Brand non-negotiables: the name is **TripleN** in copy ("3N" only inside the logo). No emoji, no
exclamation marks, "kamu" not "Anda". **Products are sold as complete sets only**: no pick-by-cut,
no mix-and-match. Gold (`gold`) is decoration only; gold-coloured words use `text-gold-ink`. One
plum primary button per view. Never pure white, never `#000`.

## Repo layout and who owns what

```
apps/store     Next.js 16 storefront, http://localhost:3000 (dev server already running)
apps/admin     Next.js 16 "TripleN Studio", http://localhost:3001 (dev server already running)
packages/ui    @triplen/ui: tokens.css (Tailwind v4 theme) + shared React components
packages/db    @triplen/db: Drizzle schema, catalog, cart, pricing (Postgres on localhost:5433, seeded)
docs/design    the handoff (read-only)
legacy/        the old app, kept for reference only. Do not import from it, do not edit it.
```

**Only edit files your task lists as yours.** If you need a change in a file you don't own (a shared
component, the schema, a layout), don't make it: describe the exact change in your final report.
Two agents writing the same file will destroy each other's work.

## Commands (rules)

- **Do not** run `pnpm install` / `pnpm add`, `next build`, or start/stop dev servers. Both dev servers
  are already running with hot reload. If you truly need a dependency, stop and report it.
- Typecheck: `pnpm --filter store typecheck`, `pnpm --filter admin typecheck`, `pnpm --filter @triplen/db typecheck`, `pnpm --filter @triplen/ui typecheck`.
- Lint: `pnpm --filter store lint` / `pnpm --filter admin lint`.
- Tests (plain `node:test` via tsx, no frameworks): `pnpm --filter @triplen/db test`.
- Check a page renders: `curl -s -o /dev/null -w "%{http_code}" http://localhost:3000/<route>` (expect 200),
  and `curl -s http://localhost:3000/<route> | grep -i "error"` to catch the Next error overlay.
- **Do not commit.** Do not touch git.
- Shell is Git Bash on Windows; prefer the Read/Write/Edit/Grep/Glob tools for files.

## Styling conventions (Tailwind v4 + tokens)

`packages/ui/src/tokens.css` defines the theme; default Tailwind colours are **removed**, so only
token colours exist:

- Colours: `linen`, `linen-raised`, `oat`, `line`, `line-strong`, `ink`, `ink-muted`, `plum`, `on-plum`,
  `plum-soft`, `plum-deep`, `on-plum-deep`, `gold`, `gold-ink`, `gold-soft`, `success`, `success-soft`,
  `danger`, `danger-soft`, `fabric-*` (swatches only). Use as `bg-linen`, `text-ink-muted`, `border-line`,
  `ring-plum`, and `bg-plum/40` for alpha.
- Type: `serif` utility (Fraunces with SOFT 100) and `font-sans` (Plus Jakarta Sans, the default).
  Sizes: `text-display-xl`, `text-display`, `text-heading-1`, `text-heading-2`, `text-product-name`,
  `text-body-lg`, `text-body`, `text-body-sm`, `text-label`, `text-price`, `text-caption`. `eyebrow`
  utility for uppercase kickers. Prices use `tabular-nums`.
- Radius: `rounded-xs` 2px, `rounded-sm` 4px (controls), `rounded-md` 10px (photos/cards),
  `rounded-lg` 18px (sheets), `rounded-full`.
- Shadows: `shadow-lift`, `shadow-float`, `shadow-piping` (the primary button's inset cream line).
  Focus ring is a global `:focus-visible` **outline** (2px plum, 2px offset), so shadow/ring utilities
  never hide it. Never use `outline-none` on a focusable element. For a visually hidden native input
  inside a styled label, put `has-focus-visible:outline-2 has-focus-visible:outline-plum
  has-focus-visible:outline-offset-2` on the label (as SizePicker does with its ring).
- `SizePicker` defaults to `name="size"`; give each picker on a page a unique `name`.
- `@triplen/ui` has no tailwind-merge: a `className` that conflicts with a component's own utility
  resolves by CSS order, so prefer wrapping over overriding.
- Easing `ease-calm`, 200ms hovers/selections, 320ms sheets. Respect reduced motion (global rule exists).
- Tap targets ≥ 44px. Content max width 1200–1280px. Product photos 4:5.
- Where a design uses an exact pixel value with no token (e.g. `clamp(44px, 6vw, 86px)`), use an
  arbitrary value: `text-[clamp(44px,6vw,86px)]`. Prefer tokens whenever one matches.
- Hex colours in className/style are only acceptable for fabric swatch gradients and the video tint
  overlay, which come straight from the design. Everything else uses tokens.
- **Night theme:** set `data-theme="night"` on `<html>` only (tokens switch automatically).

## Images and assets (already in place)

- Store: `apps/store/public/products/*.jpg`, `/logos/{lockup,mark}-{gold,night,cream}.png`,
  `/mood/*.jpg`, `/video/hero-satin.mp4` + `/video/hero-satin-poster.jpg`. Admin: `apps/admin/public/logos/`.
- Use `next/image` for photos (`fill` + `sizes`, or width/height).
- **Each product has exactly one real photo** (`product.images[0]`). Where a design shows 2–3 photos of
  one product, fill the extra slots with **zoomed crops of the same photo** (`object-position` + `scale`,
  like the design system's DetailCallout: collar, sleeve, fabric). Never show another product's photo
  as if it were this product.
- Map design `/_blob/<id>` references through `docs/design/screens/../assets` notes: lockup cream on dark
  grounds, lockup gold on light, mark for small spaces.

## Data APIs you can use (server-side only)

`@triplen/db` opens a DB pool. Import it **only** in server components, server actions and route
handlers. Client components may only `import type { ... } from '@triplen/db'`.

```ts
import { listProducts, getProductBySlug, type CatalogProduct } from '@triplen/db'
// CatalogProduct: products row + variants[{ id, size, sku, available }] + available + soldOut + lowStock
// fields: slug, number ("04"), name, pattern, swatch (sky|sage|dot|stripe|satin|paisley), cutLine,
// inside, description, fabric, priceIdr, compareAtIdr, isNew, isLimited, comfortCool/Soft/Drape (1–5),
// images[], sortOrder. Badges: isLimited → "Limited", lowStock → "Sisa sedikit", isNew → "Baru".

import { getCart, type CartView, type CartLine } from '@triplen/db'
import { formatIDR } from '@triplen/ui'          // 289000 → "Rp 289.000"
```

Store bag (cart), already built. Server components: `import { getBag } from '@/lib/bag'`.
Client components call these server actions (`'@/app/actions/bag'`), each returning
`{ ok: true } | { ok: false, message }` (show `message` as-is, it is already customer copy):
`addToBag(variantId, qty?)`, `updateBagLine(itemId, qty)` (0 removes), `removeBagLine(itemId)`,
`setBagGift(giftWrap, message)`, `applyBagVoucher(code)`, `removeBagVoucher()`.
Sample voucher: `TIDURPULAS` (10%, min Rp 300.000).

## Quality bar

- Server components by default; `'use client'` only for interactive leaves.
- Accessible: semantic landmarks, labelled controls, `aria-pressed`/`role="radio"` exactly as the
  design marks them, visible focus, alt text (decorative images `alt=""`).
- Responsive: designs come as mobile (390px) and/or desktop (1440px). Build one responsive page that
  matches both. Where only mobile exists, make desktop a sensible centred extension of the same layout.
- Admin pages show sample data from a typed module next to the page, with the design's "Data contoh"
  label, unless your task says to use real data.
- Keep it lean: no new abstractions "for later", no dead code, no comments that restate code.
- Before finishing: typecheck and lint your app clean, curl every route you built (200, no error
  overlay), then report: files created, anything you couldn't match from the design, and any change
  you need in a file you don't own.
