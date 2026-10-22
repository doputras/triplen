import { releaseExpiredHolds } from '@triplen/db'

// Ends stock holds whose payment window closed (Vercel Cron, every 5 minutes: see vercel.json).
// Vercel sends `Authorization: Bearer $CRON_SECRET` when that env var is set. Unset in production = off (503).
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret && process.env.NODE_ENV === 'production') return Response.json({ ok: false }, { status: 503 })
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) return Response.json({ ok: false }, { status: 401 })
  return Response.json({ ok: true, released: await releaseExpiredHolds() })
}
