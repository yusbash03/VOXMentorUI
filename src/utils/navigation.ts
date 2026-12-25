/** Only allow same-origin relative redirects (prevents open redirects via ?next=). */
export function safeNext(next: string | null, fallback: string) {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback
}
