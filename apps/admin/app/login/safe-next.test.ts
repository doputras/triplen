import assert from 'node:assert/strict'
import { test } from 'node:test'
import { safeNext } from './safe-next'

test('same-site paths pass through', () => {
  assert.equal(safeNext('/pesanan'), '/pesanan')
  assert.equal(safeNext('/pesanan/TN-261021-3W2V?tab=bayar#top'), '/pesanan/TN-261021-3W2V?tab=bayar#top')
})

test('anything that leaves the site, or is empty, becomes /', () => {
  for (const next of [
    '//evil.example',
    '/\t/evil.example',
    '/\n/evil.example',
    '/\r/evil.example',
    '\\/\\/evil.example',
    '\\\\evil.example',
    'https://evil.example',
    'javascript:alert(1)',
    '/.//evil.example',
    '/a/..//evil.example',
    '',
    null,
    undefined,
  ]) {
    assert.equal(safeNext(next), '/', JSON.stringify(next))
  }
})

test('a percent-encoded tab is just a path character and stays on this site', () => {
  const out = safeNext('/%09/evil.example')
  assert.equal(out, '/%09/evil.example')
  assert.equal(new URL(out, 'https://admin.triplen.id').origin, 'https://admin.triplen.id')
})
