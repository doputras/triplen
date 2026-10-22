// Local Postgres 17 without Docker: `pnpm db:dev`. Data lives in .pgdata/ (git-ignored).
// Same URL as docker-compose: postgres://postgres:postgres@localhost:5433/postgres
import EmbeddedPostgres from 'embedded-postgres'
import { existsSync } from 'node:fs'

const databaseDir = new URL('../.pgdata', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')
const pg = new EmbeddedPostgres({ databaseDir, user: 'postgres', password: 'postgres', port: 5433, persistent: true })

if (!existsSync(databaseDir)) await pg.initialise()
await pg.start()
console.log('Postgres ready on localhost:5433 (Ctrl+C to stop)')

const stop = async () => {
  await pg.stop()
  process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
