import 'server-only'
import { randomUUID } from 'node:crypto'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import { checkImage, IMAGE_HEAD_BYTES } from './image-check'

export type UploadFolder = 'products' | 'collections' | 'materials'

const BUCKET = 'catalog'

/**
 * Stores one photo and returns the URL to keep in the database.
 * Validates by magic bytes (jpg/png/webp, max 5 MB); the stored name is a random UUID, never the client's filename.
 * Validation and upload errors carry Bahasa copy the caller can show as-is. A missing production config throws an
 * English developer error, like lib/supabase.ts: it is a deploy mistake, not something staff can fix.
 * Supabase Storage (public bucket `catalog`) when SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL are set;
 * in development otherwise, apps/store/public/uploads (served by the store as /uploads/...).
 */
export async function uploadImage(file: File, folder: UploadFolder): Promise<string> {
  const head = new Uint8Array(await file.slice(0, IMAGE_HEAD_BYTES).arrayBuffer())
  const { ext, contentType } = checkImage(head, file.size)
  const key = `${folder}/${randomUUID()}.${ext}`
  const body = new Uint8Array(await file.arrayBuffer())

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (url && serviceKey) {
    const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
    const { error } = await supabase.storage.from(BUCKET).upload(key, body, { contentType, upsert: false })
    if (error) {
      console.error('Supabase Storage upload failed:', error.message)
      throw new Error('Foto gagal diunggah. Coba lagi.')
    }
    return supabase.storage.from(BUCKET).getPublicUrl(key).data.publicUrl
  }

  // Fails closed: production never writes to the server's disk.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in production.')
  }
  // ponytail: dev only. The admin runs from apps/admin, so the store's public/ folder is one level over.
  const dest = path.join(process.cwd(), '../store/public/uploads', key)
  await mkdir(path.dirname(dest), { recursive: true })
  await writeFile(dest, body)
  return `/uploads/${key}`
}
