import { describe, expect, it } from 'vitest'
import { safeRedirectPath } from './safe-redirect'

describe('safeRedirectPath', () => {
  it.each(['/', '/oggi', '/?month=2026-12&type=SUPPORTO', '/calendario/2026-12-05?from=riepilogo#entry-1'])(
    'dovrebbe conservare il path interno %s',
    (path) => {
      expect(safeRedirectPath(path)).toBe(path)
    },
  )

  it.each([
    'https://evil.test/x',
    '//evil.test/x',
    '/\\evil.test/x',
    '/\\/evil.test/x',
    '/\t/evil.test/x',
    '/\n/evil.test/x',
    '/.//evil.test/x',
    '/oggi/..//evil.test/x',
    '/%2e//evil.test/x',
    'javascript:alert(1)',
  ])('dovrebbe ricadere su / se %j porta fuori dal sito', (path) => {
    expect(safeRedirectPath(path)).toBe('/')
  })

  it.each(['/login?from=/oggi', '/setup', '/oggi/../login'])(
    'dovrebbe ricadere su / se %s è una pagina di accesso',
    (path) => {
      expect(safeRedirectPath(path)).toBe('/')
    },
  )

  it.each([null, undefined, '', 'oggi', '//'])('dovrebbe ricadere su / se il valore è %j', (value) => {
    expect(safeRedirectPath(value)).toBe('/')
  })
})
