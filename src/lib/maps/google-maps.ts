/// <reference types="google.maps" />

/**
 * Google Maps JS API loader + geocoding helpers (browser only).
 *
 * The key is a *browser* key (NEXT_PUBLIC_*), so it is public by design.
 * Protect it in Google Cloud: restrict to HTTP referrers (your Vercel domains)
 * and to the "Maps JavaScript API" + "Geocoding API" only.
 */

export const GOOGLE_MAPS_KEY = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? ''
/** Advanced markers need a Map ID. DEMO_MAP_ID works but Google recommends creating your own. */
export const GOOGLE_MAP_ID = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID'

export const hasGoogleMapsKey = () => GOOGLE_MAPS_KEY.length > 0

declare global {
  interface Window {
    __ebGoogleMapsReady?: () => void
    gm_authFailure?: () => void
  }
}

let loadPromise: Promise<typeof google> | null = null
let authFailed = false
const authFailureListeners = new Set<() => void>()

/**
 * Google calls window.gm_authFailure when the key is invalid, not enabled for
 * the Maps JavaScript API, or not allowed for this website (referrer).
 * That happens *after* the script loads, so callers subscribe to it.
 */
export function onGoogleMapsAuthFailure(cb: () => void): () => void {
  if (authFailed) {
    cb()
    return () => {}
  }
  authFailureListeners.add(cb)
  return () => authFailureListeners.delete(cb)
}

export function loadGoogleMaps(timeoutMs = 12000): Promise<typeof google> {
  if (typeof window === 'undefined') return Promise.reject(new Error('Google Maps can only load in the browser'))
  if (authFailed) return Promise.reject(new Error('Google Maps rejected the API key'))
  if (!hasGoogleMapsKey()) return Promise.reject(new Error('NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set'))
  // The @types say window.google always exists; it doesn't until the script has loaded.
  const loaded = (window as unknown as { google?: { maps?: { importLibrary?: unknown } } }).google
  if (loaded?.maps?.importLibrary) return Promise.resolve(window.google)
  if (loadPromise) return loadPromise

  loadPromise = new Promise<typeof google>((resolve, reject) => {
    window.gm_authFailure = () => {
      authFailed = true
      authFailureListeners.forEach((cb) => cb())
      authFailureListeners.clear()
    }

    const timer = window.setTimeout(() => {
      loadPromise = null
      reject(new Error('Google Maps took too long to load'))
    }, timeoutMs)

    window.__ebGoogleMapsReady = () => {
      window.clearTimeout(timer)
      resolve(window.google)
    }

    const params = new URLSearchParams({
      key: GOOGLE_MAPS_KEY,
      v: 'weekly',
      loading: 'async',
      callback: '__ebGoogleMapsReady',
      region: 'AE',
    })
    const script = document.createElement('script')
    script.src = `https://maps.googleapis.com/maps/api/js?${params.toString()}`
    script.async = true
    script.onerror = () => {
      window.clearTimeout(timer)
      loadPromise = null
      script.remove()
      reject(new Error('Google Maps script could not be loaded (network or Content-Security-Policy)'))
    }
    document.head.appendChild(script)
  })

  return loadPromise
}

export interface GeocodeHit {
  lat: number
  lng: number
  formattedAddress: string
}

const round7 = (n: number) => parseFloat(n.toFixed(7))

/** Address text → coordinates. Returns null when nothing matched. Needs the Geocoding API enabled on the key. */
export async function geocodeAddress(address: string): Promise<GeocodeHit | null> {
  const g = await loadGoogleMaps()
  const { Geocoder } = (await g.maps.importLibrary('geocoding')) as google.maps.GeocodingLibrary
  try {
    const { results } = await new Geocoder().geocode({ address, region: 'AE' })
    const top = results[0]
    if (!top) return null
    return {
      lat: round7(top.geometry.location.lat()),
      lng: round7(top.geometry.location.lng()),
      formattedAddress: top.formatted_address,
    }
  } catch (err) {
    // ZERO_RESULTS is thrown as an error by the promise API
    if (err && typeof err === 'object' && 'code' in err && (err as { code: string }).code === 'ZERO_RESULTS') return null
    throw err
  }
}

/** Coordinates → nearest street address, or null. */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  const g = await loadGoogleMaps()
  const { Geocoder } = (await g.maps.importLibrary('geocoding')) as google.maps.GeocodingLibrary
  try {
    const { results } = await new Geocoder().geocode({ location: { lat, lng } })
    return results[0]?.formatted_address ?? null
  } catch {
    return null
  }
}

/** Human-readable reason for a geocoding failure (status codes from the Maps JS API). */
export function describeGeocodeError(err: unknown): string {
  const code = err && typeof err === 'object' && 'code' in err ? String((err as { code: unknown }).code) : ''
  if (code === 'REQUEST_DENIED')
    return 'Google refused the search. Enable the Geocoding API for this key and allow this website.'
  if (code === 'OVER_QUERY_LIMIT') return 'Too many searches right now. Try again in a minute.'
  return err instanceof Error ? err.message : 'Address search failed. Try again.'
}
