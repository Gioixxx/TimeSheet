/** Origine fittizia: serve solo a risolvere il path come farebbe il browser. */
const INTERNAL_ORIGIN = 'http://internal.invalid'

/**
 * Accetta solo path interni assoluti come destinazione post-login; il resto ricade su `/`.
 * Senza questo controllo il parametro `from` del proxy diventerebbe un open redirect.
 *
 * Non basta scartare `//host`: il browser legge `\` come `/` e toglie tab e a capo, quindi anche
 * `/\host` esce dal sito. Si risolve l'indirizzo con lo stesso parser e si restituisce il
 * risultato normalizzato, mai la stringa ricevuta.
 */
export function safeRedirectPath(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.startsWith('/')) return '/'
  if (!URL.canParse(raw, INTERNAL_ORIGIN)) return '/'

  const { origin, pathname, search, hash } = new URL(raw, INTERNAL_ORIGIN)
  if (origin !== INTERNAL_ORIGIN) return '/'
  // `/.//host` resta sull'origine, ma normalizzato diventa `//host`
  if (pathname.startsWith('//')) return '/'
  if (pathname.startsWith('/login') || pathname.startsWith('/setup')) return '/'
  return pathname + search + hash
}
