import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const KEY = 'test-key-123'

async function load() {
  vi.resetModules()
  vi.stubEnv('NEXT_PUBLIC_GEOAPIFY_API_KEY', KEY)
  return import('./geoapify')
}

const okJson = (body: unknown) => new Response(JSON.stringify(body), { status: 200 })

describe('geoapify', () => {
  const fetchMock = vi.fn<typeof fetch>()
  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('geocodes with UAE bias and returns rounded coordinates', async () => {
    const { geocodeAddress } = await load()
    fetchMock.mockResolvedValue(okJson({ results: [{ lat: 25.28235471234, lon: 55.35303149876, formatted: 'Royal House' }] }))

    const hit = await geocodeAddress('  Royal House Building  ')

    expect(hit).toEqual({ lat: 25.2823547, lng: 55.3530315, formattedAddress: 'Royal House' })
    const url = new URL(String(fetchMock.mock.calls[0][0]))
    expect(url.origin + url.pathname).toBe('https://api.geoapify.com/v1/geocode/search')
    expect(url.searchParams.get('text')).toBe('Royal House Building')
    expect(url.searchParams.get('bias')).toContain('countrycode:ae')
    expect(url.searchParams.get('apiKey')).toBe(KEY)
  })

  it('returns null for blank text without calling the API, and for no results', async () => {
    const { geocodeAddress } = await load()
    expect(await geocodeAddress('   ')).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()

    fetchMock.mockResolvedValue(okJson({ results: [] }))
    expect(await geocodeAddress('nowhere')).toBeNull()
  })

  it('maps API failures to readable messages', async () => {
    const { geocodeAddress, describeGeocodeError } = await load()
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }))
    const err = await geocodeAddress('x').catch((e: unknown) => e)
    expect(describeGeocodeError(err)).toMatch(/key is invalid/)

    fetchMock.mockResolvedValue(new Response('{}', { status: 429 }))
    expect(describeGeocodeError(await geocodeAddress('x').catch((e: unknown) => e))).toMatch(/limit/)

    fetchMock.mockRejectedValue(new TypeError('offline'))
    expect(describeGeocodeError(await geocodeAddress('x').catch((e: unknown) => e))).toMatch(/connection/)
  })

  it('reverse geocode is best-effort and never throws', async () => {
    const { reverseGeocode } = await load()
    fetchMock.mockResolvedValue(okJson({ results: [{ formatted: '17a Street, Hor Al Anz, Dubai' }] }))
    expect(await reverseGeocode(25.27, 55.33)).toBe('17a Street, Hor Al Anz, Dubai')

    fetchMock.mockResolvedValue(new Response('{}', { status: 500 }))
    expect(await reverseGeocode(25.27, 55.33)).toBeNull()
  })

  it('is disabled without a key', async () => {
    vi.resetModules()
    vi.stubEnv('NEXT_PUBLIC_GEOAPIFY_API_KEY', '')
    const { hasGeoapifyKey, reverseGeocode } = await import('./geoapify')
    expect(hasGeoapifyKey()).toBe(false)
    expect(await reverseGeocode(1, 2)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })
})
