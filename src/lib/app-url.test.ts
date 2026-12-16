import { describe, it, expect, afterEach, vi } from 'vitest'
import { getAppUrl } from './app-url'

describe('getAppUrl', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('returns the configured URL', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'https://edubridge-portal-staging.vercel.app')
    expect(getAppUrl()).toBe('https://edubridge-portal-staging.vercel.app')
  })

  it('strips trailing slashes and whitespace', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '  https://portal.edubridgeeducation.com// ')
    expect(getAppUrl()).toBe('https://portal.edubridgeeducation.com')
  })

  it('falls back to localhost outside production', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '')
    vi.stubEnv('NODE_ENV', 'development')
    expect(getAppUrl()).toBe('http://localhost:3000')
  })

  it('throws in production when unset', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', '')
    vi.stubEnv('NODE_ENV', 'production')
    expect(() => getAppUrl()).toThrow(/NEXT_PUBLIC_APP_URL is not set/)
  })

  it('throws on a value that is not a URL', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'edubridge-portal-staging.vercel.app')
    expect(() => getAppUrl()).toThrow(/not a valid URL/)
  })

  it('throws on a non-http protocol', () => {
    vi.stubEnv('NEXT_PUBLIC_APP_URL', 'ftp://example.com')
    expect(() => getAppUrl()).toThrow(/http\(s\)/)
  })
})
