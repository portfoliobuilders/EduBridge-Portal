import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { NextRequest } from 'next/server'

const getClaims = vi.fn()
const rpc = vi.fn()

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn(() => ({
    auth: { getClaims },
    rpc,
  })),
}))

import { proxy } from './proxy'

const req = (path: string) => new NextRequest(`http://localhost:3000${path}`)

describe('proxy without Supabase config (fail closed)', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '')
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.restoreAllMocks()
  })

  it.each(['/', '/candidates', '/admin/settings', '/login', '/r/some-token', '/u/some-token'])(
    'refuses page %s with 503',
    async (path) => {
      const res = await proxy(req(path))
      expect(res.status).toBe(503)
    }
  )

  it.each(['/api/receipts/abc/pdf', '/api/public/receipts/abc/pdf'])(
    'refuses API %s with JSON 503',
    async (path) => {
      const res = await proxy(req(path))
      expect(res.status).toBe(503)
      expect(await res.json()).toEqual({ error: 'Service unavailable' })
    }
  )

  it.each(['/auth/callback', '/api/cron/celebrations', '/brand/edubridge-logo-color.svg'])(
    'still lets exempt path %s through',
    async (path) => {
      const res = await proxy(req(path))
      expect(res.status).toBe(200)
    }
  )
})

describe('proxy with Supabase config', () => {
  beforeEach(() => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_test')
    getClaims.mockResolvedValue({ data: null })
    rpc.mockResolvedValue({ data: false })
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('redirects a signed-out page request to /login', async () => {
    const res = await proxy(req('/candidates'))
    expect(res.status).toBe(307)
    expect(res.headers.get('location')).toContain('/login?redirectedFrom=%2Fcandidates')
  })

  it('returns 401 for a signed-out API request', async () => {
    const res = await proxy(req('/api/receipts/abc/pdf'))
    expect(res.status).toBe(401)
  })

  it('lets a public receipt through when not rate limited', async () => {
    const res = await proxy(req('/r/some-token'))
    expect(res.status).toBe(200)
  })
})
