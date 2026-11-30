import { readFile } from 'node:fs/promises'
import path from 'node:path'
import fontkit from '@pdf-lib/fontkit'
import { PDFDocument, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib'
import type { Order, OrderItem } from '@triplen/db'
import { shippingLine } from '../orders/status'
import { INSTAGRAM_QR } from './qr'

// The 100 × 150 mm shipping label, drawn to the TripleN template: Receiver, Store and Product Details boxes,
// black on white for thermal printers. Copy stays English, as on the template.

export const STORE_SENDER = { phone: '0823-8180-3263', address: 'Jl. Moch Toha, Komp pasar ikan no.55 Kota Bandung' }

const mm = (n: number) => (n * 72) / 25.4
export const LABEL_SIZE: [number, number] = [mm(100), mm(150)]
const [W, H] = LABEL_SIZE
const INK = rgb(0, 0, 0)
const LINE = 0.75 // thinnest stroke a 203 dpi thermal head prints cleanly

export type LabelItem = { name: string; cut: string; size: string; quantity: number }
export type LabelData = { number: string; shipping: string; name: string; phone: string; address: string; items: LabelItem[] }
export type LabelOrder = Pick<Order, 'number' | 'contactName' | 'whatsapp' | 'addressLine' | 'district' | 'city' | 'province' | 'postalCode' | 'courier' | 'courierService'> & {
  items: Pick<OrderItem, 'productName' | 'sku' | 'size' | 'quantity'>[]
}

/** The template's cut code from a SKU (TN-SKYG-SSSL-M): sleeve + legs letter, SS / SL / LS / LL, or Dress. */
export function cutCode(sku: string): string {
  const cut = sku.split('-')[2] ?? ''
  if (cut.startsWith('DR')) return 'Dress'
  return /^[SL]S[SL]L$/.test(cut) ? cut[0] + cut[2] : ''
}

/** 628… → 08…, the way couriers read it. Anything else (a masked marketplace number) prints as typed. */
export const localPhone = (phone: string) => (/^628\d+$/.test(phone) ? `0${phone.slice(2)}` : phone)

export function toLabelData(o: LabelOrder): LabelData {
  return {
    number: o.number,
    shipping: shippingLine(o.courier, o.courierService),
    name: o.contactName,
    phone: localPhone(o.whatsapp),
    address: `${o.addressLine}, ${o.district}, ${o.city}, ${o.province} ${o.postalCode}`,
    items: o.items.map((i) => ({ name: i.productName, cut: cutCode(i.sku), size: i.size, quantity: i.quantity })),
  }
}

type Measure = (text: string, size: number) => number

function wrap(measure: Measure, text: string, size: number, maxWidth: number): string[] {
  const lines: string[] = []
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const last = lines.at(-1)
    if (last !== undefined && measure(`${last} ${word}`, size) <= maxWidth) lines[lines.length - 1] = `${last} ${word}`
    else lines.push(word)
  }
  return lines
}

/** Cuts the end off a line until it (plus "…") fits. */
function clip(measure: Measure, line: string, size: number, maxWidth: number): string {
  let s = line
  while (s.length > 1 && measure(`${s}…`, size) > maxWidth) s = s.slice(0, -1).trimEnd()
  return `${s}…`
}

/** The largest size from `max` down to `min` (half-point steps) at which the text wraps into maxLines; at `min` the overflow is clipped with "…". */
export function fitLines(measure: Measure, text: string, maxWidth: number, maxLines: number, max: number, min: number): { size: number; lines: string[] } {
  for (let size = max; size >= min; size -= 0.5) {
    const lines = wrap(measure, text, size, maxWidth)
    if (lines.length <= maxLines && lines.every((l) => measure(l, size) <= maxWidth)) return { size, lines }
  }
  const all = wrap(measure, text, min, maxWidth)
  const lines = all.slice(0, maxLines)
  return {
    size: min,
    lines: lines.map((l, i) => (measure(l, min) > maxWidth || (all.length > maxLines && i === lines.length - 1) ? clip(measure, l, min, maxWidth) : l)),
  }
}

// Receiver box (top 92, 108 tall): the address starts at baseline 167 and the box border is at 200.
export const ADDRESS_TOP = 167
export const ADDRESS_BOTTOM = 198 // last baseline + descent must stay above this

/** The address in the Receiver box: 3 lines at 9.5 → 8.5 pt, else 4 lines at 8 → 7 pt (4 lines at 9.5 would run over the border). */
export function fitAddress(measure: Measure, text: string, maxWidth: number): { size: number; lines: string[] } {
  const three = fitLines(measure, text, maxWidth, 3, 9.5, 8.5)
  return three.lines.at(-1)?.endsWith('…') && !text.endsWith('…') ? fitLines(measure, text, maxWidth, 4, 8, 7) : three
}

/** Baseline of address line i, top-left coordinates. */
export const addressBaseline = (size: number, i: number) => ADDRESS_TOP + i * size * 1.2

export const MAX_ITEM_LINES = 6

/** Several sets: one line each, the first six; the rest are counted as "+N lainnya" next to the total. */
export function itemLines(items: LabelItem[]): { lines: string[]; hidden: number; pieces: number } {
  const label = (i: LabelItem) => `${i.name}${i.cut ? ` (${i.cut})` : ''} · ${i.size} · ${i.quantity} pcs`
  return {
    lines: items.slice(0, MAX_ITEM_LINES).map(label),
    hidden: Math.max(0, items.length - MAX_ITEM_LINES),
    pieces: items.reduce((n, i) => n + i.quantity, 0),
  }
}

// ---- Drawing ------------------------------------------------------------------------------------

export type LabelAssets = { display: Uint8Array; text: Uint8Array; sans: Uint8Array; mark: Uint8Array }

const ASSET_DIR = path.join(process.cwd(), 'components/labels/assets')
let assets: Promise<LabelAssets> | undefined

/** Fonts (static cuts of the brand's Fraunces and Plus Jakarta Sans) and the black 3N mark, read once per server. */
export function loadLabelAssets(): Promise<LabelAssets> {
  assets ??= Promise.all(['Fraunces-Display.ttf', 'Fraunces-Text.ttf', 'PlusJakartaSans-Medium.ttf', 'mark-black.png'].map((f) => readFile(path.join(ASSET_DIR, f)))).then(
    ([display, text, sans, mark]) => ({ display, text, sans, mark }),
  )
  return assets
}

type Fonts = { display: PDFFont; text: PDFFont; sans: PDFFont }

// Top-left coordinates throughout, as on the template; pdf-lib's origin is bottom-left.
const y = (top: number) => H - top

function text(page: PDFPage, s: string, x: number, baseline: number, size: number, font: PDFFont) {
  page.drawText(s, { x, y: y(baseline), size, font, color: INK })
}

function rule(page: PDFPage, x0: number, x1: number, top: number) {
  page.drawLine({ start: { x: x0, y: y(top) }, end: { x: x1, y: y(top) }, thickness: LINE, color: INK })
}

/** SVG path in top-left page coordinates. */
function svg(page: PDFPage, d: string, mode: 'fill' | 'stroke', width = LINE) {
  page.drawSvgPath(d, { x: 0, y: H, ...(mode === 'fill' ? { color: INK } : { borderColor: INK, borderWidth: width }) })
}

const roundedRect = (x: number, top: number, w: number, hgt: number, r: number) =>
  `M ${x + r} ${top} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${top + r} V ${top + hgt - r} A ${r} ${r} 0 0 1 ${x + w - r} ${top + hgt} H ${x + r} A ${r} ${r} 0 0 1 ${x} ${top + hgt - r} V ${top + r} A ${r} ${r} 0 0 1 ${x + r} ${top} Z`

/** The outer frame: rounded top, and a scalloped hem along the bottom like the store's set cards. */
function frame(x: number, top: number, w: number, hgt: number, r: number, scallop: number) {
  const n = Math.round(w / (2 * scallop))
  const s = w / (2 * n)
  let d = `M ${x + r} ${top} H ${x + w - r} A ${r} ${r} 0 0 1 ${x + w} ${top + r} V ${top + hgt}`
  for (let i = 0; i < n; i++) d += ` A ${s} ${s} 0 0 1 ${x + w - 2 * s * (i + 1)} ${top + hgt}`
  return `${d} V ${top + r} A ${r} ${r} 0 0 1 ${x + r} ${top} Z`
}

/** Ric-rac trim: a zigzag rule. */
function ricRac(x0: number, x1: number, top: number, amp = 1.5, step = 2.5) {
  let d = `M ${x0} ${top}`
  for (let x = x0 + step, up = true; x <= x1; x += step, up = !up) d += ` L ${x} ${top + (up ? -amp : amp)}`
  return d
}

/** An almond leaf from (sx, sy) to its tip (tx, ty). */
function leaf(sx: number, sy: number, tx: number, ty: number, width: number) {
  const [mx, my] = [(sx + tx) / 2, (sy + ty) / 2]
  const len = Math.hypot(tx - sx, ty - sy)
  const [nx, ny] = [(-(ty - sy) / len) * width, ((tx - sx) / len) * width]
  return `M ${sx} ${sy} Q ${mx + nx} ${my + ny} ${tx} ${ty} Q ${mx - nx} ${my - ny} ${sx} ${sy} Z`
}

/** A leaf sprig: a curved stem from (x, top) growing outward (dir -1 = left, 1 = right), leaves alternating along it. */
function sprig(x: number, top: number, dir: 1 | -1): { stem: string; leaves: string } {
  // Stem: quadratic curve P0 → P1 bending through C, in local units (+x = outward).
  const [c, p1] = [[14, 3], [30, -6]]
  const at = (t: number) => [2 * (1 - t) * t * c[0] + t * t * p1[0], 2 * (1 - t) * t * c[1] + t * t * p1[1]]
  const tangent = (t: number) => {
    const [dx, dy] = [2 * (1 - t) * c[0] + 2 * t * (p1[0] - c[0]), 2 * (1 - t) * c[1] + 2 * t * (p1[1] - c[1])]
    const len = Math.hypot(dx, dy)
    return [dx / len, dy / len]
  }
  const page = ([dx, dy]: number[]) => [x + dir * dx, top + dy]
  const leaves = [
    [0.3, -1],
    [0.45, 1],
    [0.6, -1],
    [0.75, 1],
    [0.9, -1],
    [1, 0],
  ].map(([t, side]) => {
    const [px, py] = at(t)
    const [tx, ty] = tangent(t)
    const a = side * 0.65 // ~37° off the stem
    const len = side === 0 ? 6 : 8 - t * 3
    const tip = [px + (Math.cos(a) * tx - Math.sin(a) * ty) * len, py + (Math.sin(a) * tx + Math.cos(a) * ty) * len]
    const [[sx, sy], [ex, ey]] = [page([px, py]), page(tip)]
    return leaf(sx, sy, ex, ey, 1.7)
  })
  const [[cx, cy], [ex, ey]] = [page(c), page(p1)]
  return { stem: `M ${x} ${top} Q ${cx} ${cy} ${ex} ${ey}`, leaves: leaves.join(' ') }
}

const crescent = (cx: number, cy: number, r: number) => `M ${cx} ${cy - r} A ${r} ${r} 0 0 0 ${cx} ${cy + r} A ${r * 0.3} ${r} 0 0 1 ${cx} ${cy - r} Z`
const sparkle = (cx: number, cy: number, k: number) =>
  `M ${cx} ${cy - k} Q ${cx} ${cy} ${cx + k} ${cy} Q ${cx} ${cy} ${cx} ${cy + k} Q ${cx} ${cy} ${cx - k} ${cy} Q ${cx} ${cy} ${cx} ${cy - k} Z`

function qr(page: PDFPage, x: number, top: number, size: number) {
  const m = size / INSTAGRAM_QR.length
  INSTAGRAM_QR.forEach((row, r) => {
    // One rectangle per run of dark modules: fewer seams between neighbouring squares.
    for (const run of row.matchAll(/1+/g)) {
      page.drawRectangle({ x: x + run.index * m, y: y(top + (r + 1) * m), width: run[0].length * m, height: m, color: INK })
    }
  })
}

/** Letter-spaced text centred on cx. */
function tracked(page: PDFPage, s: string, cx: number, baseline: number, size: number, font: PDFFont, tracking: number) {
  const widths = [...s].map((ch) => font.widthOfTextAtSize(ch, size))
  let x = cx - (widths.reduce((a, b) => a + b, 0) + tracking * (s.length - 1)) / 2
  ;[...s].forEach((ch, i) => {
    text(page, ch, x, baseline, size, font)
    x += widths[i] + tracking
  })
  return x - tracking // right edge
}

const BOX_X = 22
const BOX_W = W - 2 * BOX_X
const PAD = 14 // text inset inside a box, as on the template

/** A box with its heading and ric-rac; returns the top of the first row. */
function box(page: PDFPage, f: Fonts, title: string, top: number, hgt: number) {
  svg(page, roundedRect(BOX_X, top, BOX_W, hgt, 7), 'stroke', 1)
  text(page, title, BOX_X + 9, top + 21, 19, f.display)
  svg(page, ricRac(BOX_X, BOX_X + BOX_W, top + 28), 'stroke')
  return top + 28
}

function drawLabel(page: PDFPage, f: Fonts, mark: PDFImage, l: LabelData) {
  const measure = (font: PDFFont): Measure => (s, size) => font.widthOfTextAtSize(s, size)
  const inner = BOX_W - PAD - 8

  svg(page, frame(11, 11, W - 22, 383, 10, 3.5), 'stroke', 1)

  // Order number and courier, top left, for the packer.
  text(page, l.number, 20, 24, 6.5, f.sans)
  const ship = fitLines(measure(f.sans), l.shipping, 52, 2, 6.5, 5)
  ship.lines.forEach((line, i) => text(page, line, 20, 32 + i * ship.size * 1.15, ship.size, f.sans))

  // The 3N mark between two leaf sprigs.
  const markW = 66
  const markH = (markW * mark.height) / mark.width
  page.drawImage(mark, { x: (W - markW) / 2, y: y(16 + markH), width: markW, height: markH })
  for (const dir of [-1, 1] as const) {
    const s = sprig(W / 2 + dir * 38, 56, dir)
    svg(page, s.stem, 'stroke', 0.8)
    svg(page, s.leaves, 'fill')
  }

  // Instagram QR, top right.
  qr(page, W - 11 - 8 - 44, 19, 44)
  const handle = '@triplen.collections'
  text(page, handle, W - 19 - 22 - f.sans.widthOfTextAtSize(handle, 4.5) / 2, 70, 4.5, f.sans)

  // Receiver: name, phone, address.
  let top = box(page, f, 'Receiver', 92, 108)
  const name = fitLines(measure(f.text), l.name, inner, 1, 10, 7.5)
  text(page, name.lines[0], BOX_X + PAD, top + 12.5, name.size, f.text)
  rule(page, BOX_X, BOX_X + BOX_W, top + 18)
  text(page, l.phone, BOX_X + PAD, top + 30.5, 10, f.text)
  rule(page, BOX_X, BOX_X + BOX_W, top + 36)
  const addr = fitAddress(measure(f.text), l.address, inner)
  addr.lines.forEach((line, i) => text(page, line, BOX_X + PAD, addressBaseline(addr.size, i), addr.size, f.text))

  // Store.
  top = box(page, f, 'Store', 207, 68)
  text(page, STORE_SENDER.phone, BOX_X + PAD, top + 12.5, 9.5, f.text)
  rule(page, BOX_X, BOX_X + BOX_W, top + 18)
  const sender = fitLines(measure(f.text), STORE_SENDER.address, inner, 2, 8.5, 7)
  sender.lines.forEach((line, i) => text(page, line, BOX_X + PAD, top + 18 + 10.5 + i * sender.size * 1.15, sender.size, f.text))

  // Product Details: the template's three rows for one set, a list for several.
  top = box(page, f, 'Product Details', 282, 104)
  if (l.items.length === 1) {
    const [item] = l.items
    const title = fitLines(measure(f.text), `${item.name}${item.cut ? ` (${item.cut})` : ''}`, inner, 2, 10, 8)
    title.lines.forEach((line, i) => text(page, line, BOX_X + PAD, top + 15 + i * title.size * 1.2, title.size, f.text))
    rule(page, BOX_X, BOX_X + BOX_W, top + 46)
    text(page, `${item.quantity} pcs`, BOX_X + PAD, top + 57, 9.5, f.text)
    rule(page, BOX_X, BOX_X + BOX_W, top + 61)
    text(page, item.size, BOX_X + PAD, top + 72, 9.5, f.text)
  } else {
    const list = itemLines(l.items)
    const fitted = list.lines.map((line) => fitLines(measure(f.text), line, inner, 1, 8, 6.5))
    const size = Math.min(...fitted.map((x) => x.size))
    fitted.forEach((x, i) => text(page, x.lines[0], BOX_X + PAD, top + 12 + i * 9, size, f.text))
    rule(page, BOX_X, BOX_X + BOX_W, top + 61)
    text(page, `${list.pieces} pcs${list.hidden ? `  ·  +${list.hidden} lainnya` : ''}`, BOX_X + PAD, top + 72, 9.5, f.text)
  }

  // Footer wordmark under the hem, with the mark's crescent and sparkle.
  tracked(page, 'TRIPLE N', W / 2, 404.5, 5.5, f.sans, 1.6)
  const right = tracked(page, 'COLLECTIONS', W / 2, 416.5, 10.5, f.sans, 1.2)
  svg(page, crescent(right + 7, 412.5, 4.2), 'fill')
  svg(page, sparkle(right + 13, 407.5, 2.4), 'fill')
}

/** One label per page, in the given order. */
export async function renderLabels(labels: LabelData[], a: LabelAssets): Promise<Uint8Array> {
  const doc = await PDFDocument.create()
  doc.registerFontkit(fontkit)
  doc.setTitle(labels.length === 1 ? `Label ${labels[0].number}` : `Label ${labels.length} pesanan`)
  const fonts: Fonts = {
    display: await doc.embedFont(a.display, { subset: true }),
    text: await doc.embedFont(a.text, { subset: true }),
    sans: await doc.embedFont(a.sans, { subset: true }),
  }
  const mark = await doc.embedPng(a.mark)
  for (const l of labels) drawLabel(doc.addPage(LABEL_SIZE), fonts, mark, l)
  return doc.save()
}
