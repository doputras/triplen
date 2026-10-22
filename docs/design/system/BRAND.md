TripleN is premium sleepwear and loungewear for people who want comfort to look considered. The essence is **Refined Comfort**: relaxed, timeless cuts, clean pattern play, and a price that feels like a treat rather than a stretch. Every rule below serves one idea: **the fabric is the hero, the brand is the quiet frame around it.**

Contact: `triplen.sleepwear@gmail.com` · Instagram `@triplen.collections`

## Brand name and logo

- Write the name **TripleN** in all copy: one word, capital T and N, never "Triple N", "TRIPLEN" or "Triplen". **3N** is only the monogram inside the mark; never write "3N" in sentences.
- The logo lockup reads "3N Collections". Use it as drawn; never retype "Collections" in a script font elsewhere. The script lives only inside the logo.
- **Lockup** (`triplen-lockup-*.png`) for the store header on desktop, hang tags, packaging, the first and last slide of social carousels. **Mark** (`triplen-mark-*.png`) for the favicon, the app icon, avatars, woven labels, embroidery, the size-chart corner, and anywhere under 120px wide.
- Pick the ink by ground: `gold` on `linen`, `linen-raised`, `oat` and `plum-deep`; `night` on photos with light areas and for one-colour print; `cream` on `plum-deep` and dark photos. Never place the gold mark on a busy print.
- Clear space: at least the height of the "3" on every side. Minimum size: mark 24px / 8mm, lockup 120px / 35mm wide.
- Don't: stretch, rotate, outline, add a drop shadow, recolour the leaves separately, put the mark in a circle badge, or use the embroidered or sketched versions in the UI (those are mood references for embroidery and packaging foil only).

## Voice

TripleN talks like a friend with good taste: warm, calm, specific. It never shouts and never sounds like a discount stall.

- **Language.** Bahasa Indonesia for anything a customer acts on: product details, size help, shipping, checkout, care, marketplace listings. Short English lines are allowed for brand moments and for the cut names, which stay in English everywhere because they are product names: *Short Sleeve, Long Sleeve, Short Legs, Long Legs*.
- **Sentence case** for headings and buttons ("Tambah ke keranjang", "New in"). Uppercase only in the `eyebrow` style.
- **"Kamu"**, not "Anda" or "kak". Warm but not over-familiar.
- Lead with the feel, then the fact: "Katun lembut yang makin nyaman setiap dicuci." then the composition and weight.
- **No** exclamation marks, no emoji in UI or product copy, no "termurah", "promo gila", "best seller nomor 1", no countdown pressure. Discounts are stated plainly: "Hemat 20%".
- Split headlines end with a period: "Size *chart.*", "Sleep *well.*", "New *in.*"

| Instead of | Write |
| --- | --- |
| PROMO GILA!!! Diskon 50% 🔥🔥 | Hemat 20% untuk set gingham, sampai Minggu. |
| Piyama murah berkualitas | Piyama katun yang lembut, dengan detail yang dijahit rapi. |
| Click here to buy | Tambah ke keranjang |
| Ukuran tidak tersedia | Ukuran XL sedang habis. Kabari aku saat tersedia |

## Product architecture

Every top and bottom is described by its **cut**, and the cut always comes before the pattern on screen:

| Code | Cut | Pairs into |
| --- | --- | --- |
| SS | Short Sleeve | SS + SL "Short Set", SS + LL "Weekend Set" |
| LS | Long Sleeve | LS + LL "Long Set" |
| SL | Short Legs | — |
| LL | Long Legs | — |

- Name products as **Pattern + Set**: "Sky Gingham Set", "Cherry Dot Set", "Plum Satin Set". The cut goes in the `eyebrow` line above it: `SHORT SLEEVE · LONG LEGS`.
- SKU format: `TN-<PATTERN>-<CUT TOP><CUT BOTTOM>-<SIZE>`, e.g. `TN-SKYG-SSLL-M`.
- Sizes S, M, L, XL, XXL. Size charts are in centimetres and always show the garment's line drawing beside the table (see SizeChart).
- Pattern themes in the current range: **Cherry Dot** (red polka top with stripe bottoms), **Sage Gingham**, **Sky Gingham** (pink ric-rac), **Blue Stripe** (red ric-rac), **Plum Satin** (cream piping), **Rose Paisley** (dress). Each pattern has a `fabric-*` token for swatches.

## Colour

- The interface is three things: **linen** grounds, **ink** text, **plum** for action. **Gold** is jewellery: the mark, a sparkle, a single piping line. Never set text in `gold`; gold-coloured words (a "Limited" label, the member price) use `gold-ink`. If a screen has more than one gold element besides the logo, remove one.
- `linen` is the page, `linen-raised` cards and sheets, `oat` sunken bands and photo placeholders. Never pure white: white makes cream fabrics look grey in photos.
- One `plum` primary button per view. Links are `link` (plum), underlined.
- `plum-deep` is the brand block colour: footer, campaign bands, packaging, social story backgrounds. Text on it is `on-plum-deep`; the mark on it is gold or cream.
- `fabric-*` tokens are photo swatches. They appear in PatternSwatch, collection chips and social graphics, never as button, text or background colours in the UI.
- Status: `success` (teal-blue, not green) and `danger` always come with a word and an icon; they never rely on colour alone.
- **Night theme** is a real theme, not an afterthought: a plum-black ground for browsing in bed at night. Every text pair in both themes meets 4.5:1; controls and the focus ring meet 3:1.

## Typography

- Two families. **Fraunces** (serif, SOFT axis 100, rounded terminals like brushed cotton) for display, headings and product names. **Plus Jakarta Sans** (designed in Jakarta) for everything you read in order to act: body, labels, prices, forms.
- Default text is `body`; product descriptions `body-lg`; prices `price` with tabular numerals.
- `eyebrow` (uppercase, tracked) is reserved for the cut line and section kickers.
- **Split headline** is the brand's signature, taken from the existing size chart: a bold sans word (`split-bold`) followed by a Fraunces italic word (`accent-italic`) and a period. Use it for utility titles that deserve warmth: "Size *chart.*", "Care *guide.*", "New *in.*". At most one per screen.
- Never set the logo's script style, all-caps serif, or more than three type sizes in one card.

## Pattern and texture

TripleN's prints are the colour story, so graphic patterns stay in the trims:

- **Piping** — the contrast edge on collars and cuffs — is the system's signature line: `stroke-piping` (2px) in a contrasting colour, inset from the edge. The primary button carries an inset cream piping line; the selected chip has a 2px plum piping ring; the hang tag has an inset piping border.
- **Ric-rac** (the wavy trim) appears only as the RicRacDivider between storefront sections and on packaging tape. One per screen.
- Gingham, dots and stripes are drawn only inside PatternSwatch circles. Don't use them as page backgrounds.

## Spacing, shape and layout

- 4px base (`space-1` to `space-9`). Mobile gutters `space-4`, desktop `space-6`; sections `space-7` (mobile) and `space-8` (desktop). When in doubt, add space: generous margins read as premium.
- Corners: controls `radius-sm` (4px, tailored), photos and cards `radius-md`, sheets `radius-lg`, swatches and size dots `radius-full`.
- Borders before shadows. Cards are flat on `linen-raised` with a `line` hairline; `shadow-lift` only on hover, `shadow-float` only for things that float.
- Content width `container-max` (1200px); body copy no wider than `measure`. Every tap target at least `tap-min` (44px).
- Product grids: 2 columns on phones, 3 on tablets, 4 on desktop, gutter `space-4`/`space-5`. Product photos are 4:5.

## Imagery

- **Light**: soft, directional morning or late-afternoon window light with real shadows (moodboard: the yellow flower, the window-shadow bed). No flat, shadowless studio white.
- **Setting**: lived-in calm: linen bedding, a reading chair, a journal, a cup, a pet. Warm neutrals with one colour accent that echoes the print.
- **People**: relaxed, unposed movement (stretching, reading, curled in a chair), diverse body types and skin tones, faces optional. Fit must be honest: show the drape.
- **Craft**: include close-ups of the stitching, piping, buttons and fabric weave (moodboard: the sewing machine). These are the proof of "no compromises on comfort".
- **Marketplace grids**: hero shot plus detail crops labelled with DetailCallout ("Detail Kerah", "Detail Saku", "Motif Bahan"); background `linen`; never more than six callouts.
- **Avoid**: AI-generated models in final listings (customers return what doesn't match), mannequins, visible studio clutter, heavy filters, pure white backgrounds.

## Iconography

- Line icons at 24px, `stroke-control` (1.5px) stroke, round caps and joins, drawn in `ink` (or `on-plum` on plum). The set lives in the Icons asset group and in the `Icon` component; it was drawn for this system because the brand had no icon set.
- Care symbols follow ISO 3758 shapes (dots mean temperature) and appear in CareLabel, on hang tags and on product pages.
- The sparkle and crescent icons are decorative only; never use them as buttons.
- No emoji anywhere in the interface or product copy.

## Motion

- Calm and short: 200ms `cubic-bezier(.2,.7,.2,1)` for hovers and selections, 320ms for sheets. Photos cross-fade; nothing bounces or slides in from off-screen. Respect `prefers-reduced-motion`: fades only.

## States

- Hover: cards lift with `shadow-lift`; buttons darken by switching to `plum-deep` (Day). Pressed: 1px down. Selected: plum fill or 2px plum piping ring. Disabled and sold out: `ink-muted` text with a diagonal strike on size chips, never just faded. Focus: always `focus-ring`.

## Social and marketplace

- Feed posts 1080×1350 (4:5), stories 1080×1920, marketplace images 1:1 at 1000px. Use SocialFrame: `linen` or `plum-deep` ground, the mark in a corner, one split headline or `display` line, at most one supporting line.
- Shopee and Tokopedia product image 1 is the clean product on `linen`; image 2 the lifestyle shot; image 3 the detail grid with DetailCallouts; the last image the size chart.

## Print and packaging

- Colours for print: match `plum-deep` and `gold` to the nearest swatches in a physical Pantone book under daylight, then sign off a printed proof. Gold is printed as gold foil wherever the budget allows; linen is an uncoated cream stock, not white.
- Hang tag 50×90mm, 2mm corners, 4mm hole, `oat`/cream stock, gold-foil mark on the front; cut, size, care symbols and SKU on the back (HangTag).
- Packaging: `plum-deep` box or pouch, gold-foil mark, ric-rac printed tape, a cream thank-you card with one handwritten-style line set in Fraunces italic, not a script font.
