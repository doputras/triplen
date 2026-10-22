# TripleN — Store & Admin design handoff

Design for two web apps for **TripleN** (premium sleepwear & loungewear, Bandung):

1. **Store** — the customer-facing shop (mobile first, responsive desktop), with an integrated Indonesian payment flow.
2. **Admin ("TripleN Studio")** — CRM, leads, Marketing with Meta Ads, finance, accounting and inventory.

Exported from the Claude design canvas "TripleN Store & Admin" on 20 Oct 2026.

---

## What's in this folder

```
screens/
  canvas.json                 board list, sizes and order (reference only)
  store/  14 screens          customer store + checkout + payment
  admin/  10 screens          admin dashboard (AdminNav = shared sidebar)
design-system/tokens.json     TripleN tokens: colour (Day + Night), type, spacing, radius, stroke, shadow
assets/video/                 hero-satin.mp4 (6.2 MB) + poster jpg
assets/asset-map.json         maps every /_blob/<id> in the screens to a real file
```

### Important: the screens are a design spec, not production code

Each `*.dc.html` file is a "Design Component" from the canvas tool: plain HTML/inline CSS plus a small
`class Component extends DCLogic { renderVals() {...} }` script, with template tags such as
`<x-dc>`, `<sc-for list="{{ items }}">`, `<sc-if value="{{ x }}">` and `{{ holes }}`.
They won't run on their own (they need the canvas runtime `support.js`). Use them as the
**source of truth for layout, copy, exact values and interaction behaviour**, and rebuild them as
real components in the chosen stack.

- `{{ name }}` = a value computed in `renderVals()` at the bottom of the same file.
- `<sc-for list="{{ items }}" as="p">` = loop; `<sc-if value="{{ cond }}">` = conditional.
- `onClick="{{ fn }}"` = handler returned from `renderVals()`; `this.setState` = local UI state.
- `<a href="Other-Screen.dc.html">` = a navigation link between screens (prototype flow).
- `/_blob/<id>` = an image/video. Look it up in `assets/asset-map.json`.

### Assets you need to add

Logos, product photos and moodboard images aren't included. Copy them from the TripleN design
system (asset groups *Logos*, *Products*, *Moodboard*) into `assets/` at the suggested paths in
`asset-map.json`, then replace the `/_blob/...` paths. **The photo ↔ product-name pairings were made
blind and must be checked.**

---

## Brand rules (short version — full rules live in the TripleN design system README)

- Name: **TripleN** in copy; "3N" only inside the logo.
- Fonts: **Fraunces** (SOFT axis 100) for display / product names; **Plus Jakarta Sans** for UI.
  Google Fonts URL used: `Fraunces:ital,opsz,wght,SOFT@0,9..144,300..600,100;1,9..144,300..600,100` + `Plus+Jakarta+Sans:ital,wght@0,400..700;1,400..700`.
- Colour: linen `#f6f1e8` ground (never pure white), ink `#2a2030`, plum `#5b2648` = the one action colour,
  plum-deep `#3b1730` brand blocks, gold `#ab8424` is decoration only (text in gold uses gold-ink `#7a5c16`).
  Night theme is a real theme (see tokens).
- Signature details: inset "piping" line on primary buttons (`inset 0 0 0 4px plum, inset 0 0 0 6px rgba(251,245,236,.42)`),
  split headlines ("New *in.*", "Pay *gently.*"), ric-rac wave divider (max one per screen), 4px control radius, 44px tap targets.
- Voice: Bahasa Indonesia for anything the customer acts on, "kamu", no exclamation marks, no emoji, no pressure tactics.
- **Products are sold as complete sets only.** Don't build "pick by cut" or mix-and-match flows.

---

## Store screens (`screens/store/`)

| File | Screen | Notes |
| --- | --- | --- |
| `Store-Home-Desktop.dc.html` | **Official home** (desktop, responsive) | Satin video hero with plum tint + pause button; fanned "Buku Set" of arched product cards with scalloped hem; set spotlight panel (photos, comfort scales, sizes, add); "The collection." grid with swatch filters, sort, editorial tile, quick add |
| `Store-Home-Mobile.dc.html` | Home, mobile | Same design at 390px; cards scroll-snap horizontally |
| `Store-Home-Night.dc.html` | Home, night theme | Night tokens; recently viewed; gift-wrap note |
| `Store-Collection-Mobile.dc.html` | Collection | ⚠ Older style and still filters by cut. Needs restyling to match the home (swatch filters, sets only) |
| `Store-Product-Mobile.dc.html` / `Store-Product-Desktop.dc.html` | Product page | Gallery, pattern + size selection, sold-out size strike, size chart, care icons, accordions. ⚠ Older style |
| `Store-Bag-Mobile.dc.html` | Bag | Qty steppers, gift wrap + card message, voucher |
| `Store-Checkout-Mobile.dc.html` | Contact, address, courier | WhatsApp number as primary contact; GoSend / SiCepat / JNE / J&T |
| `Store-Payment-Mobile.dc.html` / `Store-Payment-Desktop.dc.html` | Payment method | QRIS (default), Virtual Account (BCA/Mandiri/BNI/BRI/Permata/CIMB), e-wallet (GoPay/OVO/DANA/ShopeePay), card with 3DS, PayLater (Kredivo/Akulaku). Desktop shows the QR inline |
| `Store-Pay-QRIS-Mobile.dc.html` | QRIS waiting screen | Mock QR, expiry as a clock time, auto-redirect note |
| `Store-Pay-VA-Mobile.dc.html` | Virtual Account | Copy buttons, per-channel instructions (m-BCA / KlikBCA / ATM) |
| `Store-Success-Mobile.dc.html` | Paid / failed | `state` prop switches between success and payment failed |

Flow: Home → Product → Bag → Checkout → Payment → QRIS or VA → Success.

Payment integration assumption: **Midtrans** (Snap / Core API). Xendit works the same way. Statuses
to handle: pending → settlement / expire / deny / cancel, via webhook, plus order holds
while unpaid.

## Admin screens (`screens/admin/`)

| File | Screen | Notes |
| --- | --- | --- |
| `AdminNav.dc.html` | Shared sidebar | `active` prop; collapses to a top bar under 860px |
| `Admin-Overview.dc.html` | Ringkasan | KPIs, daily revenue vs last month, channel split, attention list, order pipeline, best sellers with per-size stock |
| `Admin-CRM.dc.html` | Pelanggan | Segments (VIP / Loyal / Baru / Berisiko / Hadiah), customer list + profile (LTV, preferences, timeline, notes) |
| `Admin-Leads.dc.html` | Leads pipeline | Kanban; sources Meta Lead Form / Click-to-WhatsApp / IG DM; reply-time warnings |
| `Admin-Marketing.dc.html` | Marketing & Meta Ads | Ad account sync, funnel from Pixel + Conversions API, campaign table with pause/resume, creatives, CRM audiences |
| `Admin-Finance.dc.html` | Keuangan | Cash & bank, P&L summary, weekly cash flow, Midtrans reconciliation, expenses by category |
| `Admin-Accounting.dc.html` | Akuntansi | Auto journal entries from sales / settlements / stock, trial balance, reports, month-end close checklist, PPh final 0.5% |
| `Admin-Inventory.dc.html` | Produk & stok | Size × product stock matrix, reserved vs available, days of cover, restock suggestions, production POs, raw materials; multi-channel stock sync |
| `Admin-Mobile.dc.html` / `Admin-Mobile-Lead.dc.html` | Admin on phone | Overview with bottom tabs; lead detail with WhatsApp reply templates and "create payment link" |

---

## Placeholders — don't ship as-is

- **All numbers, prices, customers, leads, campaigns and accounting figures are sample data** (admin pages carry a "Data contoh" label).
- Policies and claims to confirm: same-day dispatch before 15.00, free size exchange within 14 days, free gift wrap, GoSend in Bandung, fabric specs (gsm, composition), size chart measurements, comfort scores.
- Merchant name / NMID on the QRIS screen, VA number and bank channel steps are mock values.
- Tax treatment (PPh final UMKM 0.5%, due the 15th of the next month) must be confirmed with an accountant.
- The 6.2 MB hero video is heavy for mobile data. Recommended: an 8–10 s seamless loop around 1.5–2 MB, plus a smaller mobile version.

## Suggested build order

1. Store: Home → Product → Bag → Checkout → Payment (Midtrans) → order status.
2. Admin: Orders + Inventory + payment reconciliation first (they run the business).
3. Then CRM/Leads, Meta Ads sync (Marketing API + Lead Ads webhooks + Conversions API), Finance/Accounting.
