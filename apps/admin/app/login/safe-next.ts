const BASE = 'http://same-site.invalid'

/**
 * Only same-site paths: "/pesanan" yes, "//evil.com", "https://evil.com" and "/\t/evil.com" no.
 * Parses the way a browser will (it drops tabs and newlines and reads "\" as "/"), so what we check is what it follows.
 */
export function safeNext(next: string | null | undefined): string {
  if (!next) return '/'
  try {
    const url = new URL(next, BASE)
    const path = url.pathname + url.search + url.hash
    // "/.//evil.com" normalises to the path "//evil.com", which a redirect would read as another host.
    return url.origin === BASE && !path.startsWith('//') ? path : '/'
  } catch {
    return '/'
  }
}
