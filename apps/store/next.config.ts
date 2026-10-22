import type { NextConfig } from 'next'
import path from 'node:path'

// ponytail: one .env at the repo root, shared by both apps and packages/db.
try { process.loadEnvFile(path.resolve(process.cwd(), '../../.env')) } catch {}

// Uploaded photos live in the Supabase Storage bucket `catalog` (see apps/admin/lib/storage.ts). Without Supabase
// (development) they are served from public/uploads instead.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL

const nextConfig: NextConfig = {
  transpilePackages: ['@triplen/ui', '@triplen/db'],
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: supabaseUrl ? [new URL('/storage/v1/object/public/catalog/**', supabaseUrl)] : [],
  },
}

export default nextConfig
