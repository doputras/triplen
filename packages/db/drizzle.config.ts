import { defineConfig } from 'drizzle-kit'
import path from 'node:path'

try { process.loadEnvFile(path.resolve(__dirname, '../../.env')) } catch {}

export default defineConfig({
  schema: './src/schema.ts',
  out: './migrations',
  dialect: 'postgresql',
  casing: 'snake_case',
  dbCredentials: { url: process.env.DATABASE_URL! },
})
