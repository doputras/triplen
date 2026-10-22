import { handleNotification } from '@/lib/payments'

// Midtrans HTTP notification. Set the dashboard's Payment Notification URL to <STORE_URL>/api/webhooks/midtrans.
// 200 for handled, duplicate and unknown notifications (so Midtrans stops retrying), 401 for a bad signature,
// 503 when the status re-fetch or the database fails (Midtrans retries).
export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const result = await handleNotification(body)
  return Response.json({ ok: result.status === 200, outcome: result.outcome }, { status: result.status })
}
