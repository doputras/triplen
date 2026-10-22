import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import * as schema from './schema'

const url = process.env.DATABASE_URL
if (!url) throw new Error('DATABASE_URL is not set. Copy .env.example to .env at the repo root.')

// ponytail: one small pool per server process, reused across Next dev hot reloads.
// prepare:false keeps it compatible with Supabase's transaction pooler (port 6543).
const g = globalThis as unknown as { triplenSql?: postgres.Sql }
const client = g.triplenSql ?? postgres(url, { prepare: false, max: 5 })
if (process.env.NODE_ENV !== 'production') g.triplenSql = client

export const db = drizzle(client, { schema, casing: 'snake_case' })
export type DB = typeof db
export type Tx = Parameters<Parameters<DB['transaction']>[0]>[0]
