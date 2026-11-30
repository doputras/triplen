import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PDFDocument } from 'pdf-lib'
import { shippingLine } from '../orders/status'
import { ADDRESS_BOTTOM, LABEL_SIZE, addressBaseline, cutCode, fitAddress, fitLines, itemLines, loadLabelAssets, localPhone, renderLabels, toLabelData, type LabelData } from './label'

test('cutCode: sleeve + legs letter from the SKU, Dress for dresses', () => {
  assert.equal(cutCode('TN-SKYG-SSSL-M'), 'SS')
  assert.equal(cutCode('TN-CHRD-SSLL-L'), 'SL')
  assert.equal(cutCode('TN-BLST-LSLL-XL'), 'LL')
  assert.equal(cutCode('TN-ABCD-LSSL-S'), 'LS')
  assert.equal(cutCode('TN-RPAI-DRSS-M'), 'Dress')
  assert.equal(cutCode('CUSTOM'), '')
})

test('localPhone: 628… becomes 08…, masked marketplace numbers print as typed', () => {
  assert.equal(localPhone('62818194681'), '0818194681')
  assert.equal(localPhone('******47'), '******47')
})

test('shippingLine: courier + service, without repeating the courier', () => {
  assert.equal(shippingLine('jne', 'REG'), 'JNE REG')
  assert.equal(shippingLine('jne', 'JNE Reguler'), 'JNE Reguler')
  assert.equal(shippingLine('gosend', 'GoSend Same Day'), 'GoSend Same Day')
  assert.equal(shippingLine('anteraja', 'Regular'), 'AnterAja Regular')
  assert.equal(shippingLine('other', 'Paxel Sameday'), 'Paxel Sameday')
})

// 1 unit per character per point: a 10-character line at size 1 is 10 wide.
const measure = (s: string, size: number) => s.length * size

test('fitLines: shrinks before wrapping past maxLines, then clips the last line', () => {
  assert.deepEqual(fitLines(measure, 'satu dua', 100, 1, 10, 7), { size: 10, lines: ['satu dua'] })
  // 18 chars: too wide at 10 (180), fits at 5.5 (99).
  assert.deepEqual(fitLines(measure, 'Komp Telanai indah', 100, 1, 10, 5).size, 5.5)
  const long = fitLines(measure, 'Komp Telanai indah blok D 15-16 Telanaipura Jambi 36122', 40, 2, 4, 3)
  assert.equal(long.size, 3)
  assert.equal(long.lines.length, 2)
  assert.ok(long.lines[1].endsWith('…'))
  for (const line of long.lines) assert.ok(measure(line, long.size) <= 40, `"${line}" overflows`)
})

test('fitAddress: a 150-character address stays inside the Receiver box (border at 200 pt)', async () => {
  const a = await loadLabelAssets()
  const doc = await PDFDocument.create()
  doc.registerFontkit((await import('@pdf-lib/fontkit')).default)
  const font = await doc.embedFont(a.text)
  const measure = (s: string, size: number) => font.widthOfTextAtSize(s, size)
  const inner = LABEL_SIZE[0] - 2 * 22 - 14 - 8 // W - 2 * BOX_X - PAD - 8
  const addr = 'Jl. Setiabudi No. 8 RT 03 RW 04 dekat Masjid Al-Ikhlas samping warung Bu Eni pagar hijau, Sukajadi, Kota Bandung, Jawa Barat 40162 patokan'.padEnd(150, 'x')
  for (const text of [addr, 'Jl. Dago No. 112, Coblong, Kota Bandung, Jawa Barat 40132']) {
    const { size, lines } = fitAddress(measure, text, inner)
    assert.ok(lines.length <= 4)
    assert.ok(addressBaseline(size, lines.length - 1) + 0.3 * size <= ADDRESS_BOTTOM, `${size}pt x ${lines.length}`)
  }
})

test('itemLines: six lines, the rest counted, every piece in the total', () => {
  const items = Array.from({ length: 9 }, (_, i) => ({ name: `Set ${i + 1}`, cut: 'SS', size: 'M', quantity: 2 }))
  const list = itemLines(items)
  assert.equal(list.lines.length, 6)
  assert.equal(list.hidden, 3)
  assert.equal(list.pieces, 18)
  assert.equal(list.lines[0], 'Set 1 (SS) · M · 2 pcs')
})

const order = {
  number: 'TN-261022-7KQ4',
  contactName: 'Ibu Maria',
  whatsapp: '62818194681',
  addressLine: 'Komp Telanai indah blok D 15-16',
  district: 'Telanaipura',
  city: 'Kota Jambi',
  province: 'Jambi',
  postalCode: '36122',
  courier: 'jne',
  courierService: 'JNE Reguler',
  items: [{ productName: 'Blue Stripe Set', sku: 'TN-BLST-LSLL-L', size: 'L' as const, quantity: 1 }],
}

test('toLabelData: receiver, shipping and items from an order', () => {
  assert.deepEqual(toLabelData(order), {
    number: 'TN-261022-7KQ4',
    shipping: 'JNE Reguler',
    name: 'Ibu Maria',
    phone: '0818194681',
    address: 'Komp Telanai indah blok D 15-16, Telanaipura, Kota Jambi, Jambi 36122',
    items: [{ name: 'Blue Stripe Set', cut: 'LL', size: 'L', quantity: 1 }],
  })
})

test('renderLabels: one 100 x 150 mm page per order, in order, long content included', async () => {
  const one = toLabelData(order)
  const many: LabelData = {
    ...one,
    number: 'TN-261022-MANY',
    name: 'Ibu Maria Magdalena Kusumawardhani Prawiranegara',
    items: Array.from({ length: 9 }, (_, i) => ({ name: `Sage Gingham Short Set ${i + 1}`, cut: 'SS', size: 'XXL', quantity: 1 })),
  }
  const masked = { ...one, number: 'TN-261022-SHPE', phone: '******47' }
  const bytes = await renderLabels([one, many, masked], await loadLabelAssets())
  const pdf = await PDFDocument.load(bytes)
  assert.equal(pdf.getPageCount(), 3)
  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize()
    assert.ok(Math.abs(width - LABEL_SIZE[0]) < 0.01 && Math.abs(height - LABEL_SIZE[1]) < 0.01)
  }
})
