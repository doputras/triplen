import assert from 'node:assert/strict'
import { test } from 'node:test'
import { checkImage, detectImage, IMAGE_HEAD_BYTES, MAX_IMAGE_BYTES } from './image-check'

const JPEG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 0, 0x10, 0x4a, 0x46, 0x49, 0x46, 0, 1])
const PNG = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d])
const WEBP = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x45, 0x42, 0x50]) // RIFF....WEBP
const WAV = Uint8Array.from([0x52, 0x49, 0x46, 0x46, 0x24, 0, 0, 0, 0x57, 0x41, 0x56, 0x45]) // RIFF....WAVE
const GIF = Uint8Array.from([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 1, 0, 1, 0, 0, 0])
const TYPE_ERROR = 'Foto harus JPG, PNG atau WebP.'
const SIZE_ERROR = 'Ukuran foto maksimal 5 MB.'

test('jpg, png and webp are recognised by their magic bytes', () => {
  assert.deepEqual(detectImage(JPEG), { ext: 'jpg', contentType: 'image/jpeg' })
  assert.deepEqual(detectImage(PNG), { ext: 'png', contentType: 'image/png' })
  assert.deepEqual(detectImage(WEBP), { ext: 'webp', contentType: 'image/webp' })
})

test('other formats are refused, including RIFF files that are not WebP', () => {
  for (const head of [WAV, GIF, new Uint8Array(IMAGE_HEAD_BYTES), new Uint8Array(0), Uint8Array.from([0xff, 0xd8])]) {
    assert.equal(detectImage(head), null)
    assert.throws(() => checkImage(head, 1000), { message: TYPE_ERROR })
  }
})

test('a truncated signature is not enough', () => {
  assert.equal(detectImage(PNG.slice(0, 7)), null) // PNG needs all 8 bytes
  assert.equal(detectImage(WEBP.slice(0, 11)), null) // WEBP tag incomplete
})

test('only the leading bytes count: a lying name or MIME type cannot matter', () => {
  const text = new TextEncoder().encode('<script>alert(1)</script>')
  assert.throws(() => checkImage(text.slice(0, IMAGE_HEAD_BYTES), text.length), { message: TYPE_ERROR })
})

test('5 MB passes and one byte more is refused, with the size message first', () => {
  assert.equal(MAX_IMAGE_BYTES, 5 * 1024 * 1024)
  assert.equal(checkImage(JPEG, MAX_IMAGE_BYTES).ext, 'jpg')
  assert.throws(() => checkImage(JPEG, MAX_IMAGE_BYTES + 1), { message: SIZE_ERROR })
  assert.throws(() => checkImage(GIF, MAX_IMAGE_BYTES + 1), { message: SIZE_ERROR })
})
