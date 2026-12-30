import { describe, expect, it } from 'vitest'
import { isDateKey } from './dates'

describe('isDateKey', () => {
  it('dovrebbe accettare un giorno esistente', () => {
    expect(isDateKey('2028-02-29')).toBe(true)
  })

  it.each(['2026-02-31', '2026-02-29', '2026-13-01', '2026-00-10', '2026-1-5', 'abc', ''])(
    'dovrebbe rifiutare %s',
    (value) => {
      expect(isDateKey(value)).toBe(false)
    },
  )
})
