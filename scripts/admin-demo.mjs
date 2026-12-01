// Static demo of the admin (TripleN Studio) for GitHub Pages: `pnpm demo:admin` builds dist/admin-demo/,
// `pnpm demo:admin --publish` also force-pushes it to the gh-pages branch (served at https://<owner>.github.io/triplen/).
//
// It runs the real admin (a production build, TRIPLEN_DEMO=1) against a throwaway Postgres filled by seed.ts + demo-seed.ts,
// saves every page it can reach as plain HTML, and adds demo.js: links go to the saved copies (a static host has no
// RSC payloads), saves and searches that need the server show a short note instead.
// ponytail: one snapshot, so a filter/search result exists only if a link on some page points to it.
import EmbeddedPostgres from 'embedded-postgres'
import { execSync, spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const BASE = '/triplen' // the repo name: GitHub Pages serves a project site under it
const PG_PORT = 5434
const APP_PORT = 3101
const origin = `http://localhost:${APP_PORT}`
const root = path.resolve(import.meta.dirname, '..')
const admin = path.join(root, 'apps/admin')
const out = path.join(root, 'dist/admin-demo')

// Everything the build sees comes from here, never from the real .env (env vars beat .env files).
const env = {
  ...process.env,
  TRIPLEN_DEMO: '1',
  DATABASE_URL: `postgres://postgres:postgres@localhost:${PG_PORT}/postgres`,
  NEXT_PUBLIC_SUPABASE_URL: '',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: '',
  MIDTRANS_SERVER_KEY: '',
  MIDTRANS_CLIENT_KEY: '',
  MIDTRANS_IS_PRODUCTION: '',
  STORE_URL: BASE, // product photos: copied from the store's public/ below
  NEXT_TELEMETRY_DISABLED: '1',
}
const run = (cmd, cwd = root) => execSync(cmd, { cwd, env, stdio: 'inherit' })

/** A link as the snapshot knows it: under BASE, no trailing slash, no hash, empty params dropped, params sorted. Also runs in demo.js. */
function demoKey(raw, here, base) {
  const u = new URL(raw, here)
  if (u.origin !== new URL(here).origin) return null
  if (u.pathname !== base && !u.pathname.startsWith(base + '/')) u.pathname = base + u.pathname
  for (const [k, v] of [...u.searchParams]) if (!v) u.searchParams.delete(k)
  u.searchParams.sort()
  return (u.pathname.replace(/\/+$/, '') || '/') + u.search
}

/** Where a page or file lives in the snapshot (a URL under BASE). */
function staticUrl(key, isHtml, type) {
  const [p, q] = key.split('?')
  if (!isHtml && /\.\w+$/.test(p)) return p // icon.png?v=… → icon.png
  const dir = q ? `${p}/~${q.replace(/[^\w.-]+/g, '_')}` : p
  return isHtml ? `${dir}/` : dir + (type.includes('pdf') ? '.pdf' : '')
}

const pg = new EmbeddedPostgres({ databaseDir: mkdtempSync(path.join(tmpdir(), 'triplen-demo-pg-')), user: 'postgres', password: 'postgres', port: PG_PORT, persistent: false })
let server
try {
  await pg.initialise()
  await pg.start()
  run('pnpm --filter @triplen/db migrate')
  run('pnpm --filter @triplen/db seed')
  run('pnpm --filter @triplen/db exec tsx src/demo-seed.ts')
  run('pnpm --filter admin build')

  server = spawn(process.execPath, [path.join(admin, 'node_modules/next/dist/bin/next'), 'start', '--port', String(APP_PORT)], { cwd: admin, env, stdio: 'inherit' })
  for (let i = 0; ; i++) {
    if (await fetch(`${origin}${BASE}/`).then((r) => r.ok, () => false)) break
    if (i > 60) throw new Error('The admin did not start.')
    await new Promise((r) => setTimeout(r, 1000))
  }

  // Crawl: every same-site href/src/action on every page, until nothing new turns up.
  const saved = new Map() // key → { url, body }
  const queue = [demoKey(`${BASE}/`, origin, BASE)]
  const seen = new Set(queue)
  while (queue.length) {
    const key = queue.shift()
    if (key.startsWith(`${BASE}/_next/`)) continue // copied whole below
    const res = await fetch(origin + key)
    const type = res.headers.get('content-type') ?? ''
    if (!res.ok) {
      if (!(res.status === 404 && /\.\w+$/.test(key))) console.warn(`skip ${res.status} ${key}`) // photos are copied from the store below
      continue
    }
    const isHtml = type.includes('text/html')
    const body = isHtml ? await res.text() : Buffer.from(await res.arrayBuffer())
    saved.set(key, { url: staticUrl(key, isHtml, type), body })
    if (!isHtml) continue
    for (const [, raw] of body.matchAll(/\s(?:href|src|action)="([^"#][^"]*)"/g)) {
      const next = demoKey(raw.replaceAll('&amp;', '&'), origin + key, BASE)
      if (next && !seen.has(next) && seen.size < 800) seen.add(next), queue.push(next)
    }
  }
  console.log(`Saved ${saved.size} pages and files.`)

  rmSync(out, { recursive: true, force: true })
  const write = (url, body) => {
    const file = path.join(out, url.slice(BASE.length), url.endsWith('/') ? 'index.html' : '')
    mkdirSync(path.dirname(file), { recursive: true })
    writeFileSync(file, body)
  }
  cpSync(path.join(admin, '.next/static'), path.join(out, '_next/static'), { recursive: true })
  cpSync(path.join(admin, 'public'), out, { recursive: true })
  for (const dir of ['products', 'mood']) cpSync(path.join(root, 'apps/store/public', dir), path.join(out, dir), { recursive: true })
  cpSync(path.join(root, 'apps/store/public/video/hero-satin-poster.jpg'), path.join(out, 'video/hero-satin-poster.jpg'))
  writeFileSync(path.join(out, '.nojekyll'), '') // Jekyll would hide _next/

  const map = Object.fromEntries([...saved].map(([key, { url }]) => [key, url]))
  writeFileSync(path.join(out, 'demo.js'), demoScript(map))
  const tag = `<meta name="robots" content="noindex"><script src="${BASE}/demo.js"></script></head>`
  for (const { url, body } of saved.values()) {
    // The Logo renders a plain /logos/ path (next/image adds no basePath); this also catches the copy in the RSC payload.
    write(url, typeof body === 'string' ? body.replace('</head>', tag).replaceAll('"/logos/', `"${BASE}/logos/`) : body)
  }

  // Nothing secret may reach a public page: no value from the real .env (keys, tokens, database URL).
  const secrets = existsSync(path.join(root, '.env'))
    ? readFileSync(path.join(root, '.env'), 'utf8')
        .split('\n')
        .map((l) => l.match(/^\s*(\w*(?:KEY|SECRET|TOKEN|PASSWORD|DATABASE_URL)\w*)\s*=\s*["']?(.+?)["']?\s*$/))
        .filter((m) => m && m[2].length >= 8)
    : []
  const leaked = []
  for (const f of readdirSync(out, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())) {
    const file = path.join(f.parentPath, f.name)
    const text = readFileSync(file, 'latin1')
    for (const [, name, value] of secrets) if (text.includes(value)) leaked.push(`${name} in ${path.relative(out, file)}`)
  }
  if (leaked.length) {
    rmSync(out, { recursive: true, force: true })
    throw new Error(`Secrets found in the demo output, deleted it:\n${leaked.join('\n')}`)
  }
  console.log(`Demo ready in ${path.relative(root, out)} (${saved.size} pages and files).`)
} finally {
  if (server) process.platform === 'win32' ? execSync(`taskkill /pid ${server.pid} /T /F`, { stdio: 'ignore' }) : server.kill()
  await pg.stop()
}

if (process.argv.includes('--publish')) {
  const remote = execSync('git remote get-url origin', { cwd: root }).toString().trim()
  rmSync(path.join(out, '.git'), { recursive: true, force: true })
  for (const cmd of ['git init -q -b gh-pages', 'git -c core.autocrlf=false add -A', 'git commit -q -m "Admin demo"', `git push -f ${remote} gh-pages`]) run(cmd, out)
  console.log('Pushed to gh-pages.')
}

function demoScript(map) {
  return `// Added by scripts/admin-demo.mjs: keeps the static TripleN Studio demo usable without its server.
(() => {
  const BASE = ${JSON.stringify(BASE)}
  const MAP = ${JSON.stringify(map)}
  const demoKey = ${demoKey}
  const NOTE = 'Demo · data contoh, perubahan tidak disimpan'
  let pill, timer, err
  // A script error shows in the pill: on a phone there is no console to read it from.
  addEventListener('error', (e) => ((err = 'Error: ' + e.message), say(err, 15000)))
  // Shrinks back to "Demo" so it does not cover the page for long (phones).
  const say = (text, ms = 4000) => {
    if (!pill) return
    pill.textContent = text
    clearTimeout(timer)
    timer = setTimeout(() => (pill.textContent = 'Demo'), ms)
  }
  addEventListener('load', () => {
    const style = document.createElement('style')
    style.textContent = '#tn-demo{position:fixed;z-index:60;right:16px;bottom:16px;max-width:calc(100vw - 32px);padding:10px 14px;border-radius:4px;background:#3b1730;color:#f6f1e8;font-family:inherit;font-size:13px;font-weight:600;line-height:1.4;box-shadow:0 6px 20px rgba(42,32,48,.25)}@media (max-width:859px){#tn-demo{bottom:96px;right:12px}}'
    pill = document.createElement('div')
    pill.id = 'tn-demo'
    pill.setAttribute('role', 'status')
    pill.title = NOTE
    document.head.append(style)
    document.body.append(pill)
    say(err ?? NOTE, err ? 15000 : 6000)
  })
  // Capture on window runs before React and the Next router: links go to the saved copies, the browser follows them.
  addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href]')
    const href = a && a.getAttribute('href')
    if (!href || href.startsWith('#') || a.target === '_blank') return
    const key = demoKey(href, location.href, BASE)
    if (!key) return
    e.stopPropagation()
    if (MAP[key]) a.href = MAP[key]
    else e.preventDefault(), say('Demo: halaman ini tidak tersedia.')
  }, true)
  addEventListener('submit', (e) => {
    const form = e.target
    const action = form.getAttribute('action')
    e.preventDefault()
    e.stopPropagation()
    if (!action || action.startsWith('javascript:') || form.method !== 'get') return say('Demo: perubahan tidak disimpan.')
    const query = new URLSearchParams(new FormData(form, e.submitter)).toString()
    const key = demoKey(action + (query ? '?' + query : ''), location.href, BASE)
    if (MAP[key]) location.href = MAP[key]
    else say('Demo: pencarian ini tidak tersedia, coba tab dan tautan yang ada.')
  }, true)
})()
`
}
