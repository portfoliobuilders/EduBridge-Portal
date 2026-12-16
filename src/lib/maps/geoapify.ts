/**
 * Geoapify map tiles + geocoding (browser only).
 *
 * The key is a *browser* key (NEXT_PUBLIC_*): map tiles are fetched by the browser, so it is
 * public by design. Protect it in the Geoapify dashboard (API key → Allowed origins) by
 * listing only your own domains.
 * Docs: https://apidocs.geoapify.com/docs/geocoding/  ·  https://apidocs.geoapify.com/docs/maps/
 */

export const GEOAPIFY_KEY = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY ?? ''
export const hasGeoapifyKey = () => GEOAPIFY_KEY.length > 0

/** `{r}` → "@2x" on high-DPI screens (Leaflet fills it in). */
export const geoapifyTileUrl = (key = GEOAPIFY_KEY) =>
  `https://maps.geoapify.com/v1/tile/osm-bright/{z}/{x}/{y}{r}.png?apiKey=${encodeURIComponent(key)}`

export const GEOAPIFY_ATTRIBUTION =
  'Powered by <a href="https://www.geoapify.com/" target="_blank" rel="noopener">Geoapify</a> | © OpenMapTiles © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'

const GEOCODE_API = 'https://api.geoapify.com/v1/geocode'
/** Dubai office area — results near here rank first; other countries still match. */
const BIAS = 'countrycode:ae|proximity:55.3346,25.277'

export interface GeocodeHit {
  lat: number
  lng: number
  formattedAddress: string
}

export class GeocodeError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message)
    this.name = 'GeocodeError'
  }
}

interface GeoapifyResult {
  lat?: number
  lon?: number
  formatted?: string
}

async function callGeocode(path: 'search' | 'reverse', params: Record<string, string>): Promise<GeoapifyResult[]> {
  if (!hasGeoapifyKey()) throw new GeocodeError(0, 'NEXT_PUBLIC_GEOAPIFY_API_KEY is not set')
  const url = new URL(`${GEOCODE_API}/${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set('format', 'json')
  url.searchParams.set('lang', 'en')
  url.searchParams.set('apiKey', GEOAPIFY_KEY)

  let res: Response
  try {
    res = await fetch(url, { cache: 'no-store' })
  } catch {
    throw new GeocodeError(0, 'Network error')
  }
  if (!res.ok) throw new GeocodeError(res.status, `Geoapify responded ${res.status}`)
  const body = (await res.json()) as { results?: GeoapifyResult[] }
  return body.results ?? []
}

const toHit = (r: GeoapifyResult | undefined): GeocodeHit | null =>
  r && typeof r.lat === 'number' && typeof r.lon === 'number'
    ? { lat: parseFloat(r.lat.toFixed(7)), lng: parseFloat(r.lon.toFixed(7)), formattedAddress: r.formatted ?? '' }
    : null

/** Address text → best match, or null when nothing matches. Throws GeocodeError on API failure. */
export async function geocodeAddress(text: string): Promise<GeocodeHit | null> {
  const query = text.trim()
  if (!query) return null
  const results = await callGeocode('search', { text: query, bias: BIAS, limit: '1' })
  return toHit(results[0])
}

/** Coordinates → street address. Best-effort: returns null on any failure. */
export async function reverseGeocode(lat: number, lng: number): Promise<string | null> {
  try {
    const results = await callGeocode('reverse', { lat: String(lat), lon: String(lng) })
    return results[0]?.formatted ?? null
  } catch {
    return null
  }
}

export function describeGeocodeError(err: unknown): string {
  const status = err instanceof GeocodeError ? err.status : 0
  if (status === 401 || status === 403)
    return 'Address search was refused: the Geoapify API key is invalid or not allowed for this website.'
  if (status === 429) return 'Address search limit reached for today. Drag the pin or use your location instead.'
  return 'Address search failed. Check your connection, or drag the pin instead.'
}
