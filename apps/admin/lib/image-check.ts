// Pure upload checks (no server-only import, no I/O) so storage.test.ts can run them. lib/storage.ts does the writing.

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024

export type ImageKind = { ext: 'jpg' | 'png' | 'webp'; contentType: string }

/** How many leading bytes `detectImage` needs ("RIFF" + 4 size bytes + "WEBP"). */
export const IMAGE_HEAD_BYTES = 12

const startsWith = (b: Uint8Array, sig: number[], at = 0) => sig.every((v, i) => b[at + i] === v)

/** What the bytes are, by magic number. The client's filename and MIME type are never consulted. */
export function detectImage(head: Uint8Array): ImageKind | null {
  if (startsWith(head, [0xff, 0xd8, 0xff])) return { ext: 'jpg', contentType: 'image/jpeg' }
  if (startsWith(head, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { ext: 'png', contentType: 'image/png' }
  if (startsWith(head, [0x52, 0x49, 0x46, 0x46]) && startsWith(head, [0x57, 0x45, 0x42, 0x50], 8)) {
    return { ext: 'webp', contentType: 'image/webp' }
  }
  return null
}

/** Throws a Bahasa message the caller can show as-is; returns the detected type otherwise. */
export function checkImage(head: Uint8Array, size: number): ImageKind {
  if (size > MAX_IMAGE_BYTES) throw new Error('Ukuran foto maksimal 5 MB.')
  const kind = detectImage(head)
  if (!kind) throw new Error('Foto harus JPG, PNG atau WebP.')
  return kind
}
