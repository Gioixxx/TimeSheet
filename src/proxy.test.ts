import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import proxy from './proxy'

const BASE = 'http://localhost:3000'

async function loginFrom(path: string): Promise<string | null> {
  const response = await proxy(new NextRequest(`${BASE}${path}`))
  const location = new URL(response.headers.get('location') ?? BASE)
  expect(location.pathname).toBe('/login')
  return location.searchParams.get('from')
}

describe('proxy senza sessione', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_ENABLED', 'true')
    vi.stubEnv('AUTH_SECRET', 'segreto-di-prova-solo-per-i-test')
  })
  afterEach(() => vi.unstubAllEnvs())

  it('dovrebbe ricordare anche i filtri se l’indirizzo ha una query', async () => {
    expect(await loginFrom('/?month=2026-12&type=SUPPORTO')).toBe('/?month=2026-12&type=SUPPORTO')
  })

  it('dovrebbe ricordare il solo percorso se non c’è query', async () => {
    expect(await loginFrom('/oggi')).toBe('/oggi')
  })
})
