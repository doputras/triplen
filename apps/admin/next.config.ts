import type { NextConfig } from 'next'
import path from 'node:path'

// ponytail: one .env at the repo root, shared by both apps and packages/db.
try { process.loadEnvFile(path.resolve(process.cwd(), '../../.env')) } catch {}

const nextConfig: NextConfig = {
  transpilePackages: ['@triplen/ui', '@triplen/db'],
  images: { formats: ['image/avif', 'image/webp'] },
  // Photo uploads (5 MB max, see lib/image-check.ts) arrive in a server action body: leave room for the multipart overhead.
  experimental: { serverActions: { bodySizeLimit: '6mb' } },
  // The label route reads its fonts and logo from disk at runtime: make sure deployments ship them.
  outputFileTracingIncludes: { '/pesanan/label': ['./components/labels/assets/**'] },
}

export default nextConfig
