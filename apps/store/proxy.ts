import { NextResponse, type NextRequest } from 'next/server'
import { ATTRIBUTION_PARAMS } from '@/lib/attribution'

// Copies utm_* and fbclid from a landing URL into first-party cookies, so placeOrder can store where the order came from.
export function proxy(request: NextRequest) {
  const response = NextResponse.next()
  for (const name of ATTRIBUTION_PARAMS) {
    const value = request.nextUrl.searchParams.get(name)
    if (value) {
      response.cookies.set(name, value.slice(0, 255), {
        maxAge: 30 * 24 * 60 * 60,
        sameSite: 'lax',
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
      })
    }
  }
  return response
}

export const config = {
  // Page requests only: not api, _next, or anything with a file extension.
  matcher: ['/((?!api/|_next/|.*\\..*).*)'],
}
