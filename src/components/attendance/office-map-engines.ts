import type { LeafletMouseEvent, TileLayer } from 'leaflet'
import { GEOAPIFY_ATTRIBUTION, geoapifyTileUrl, hasGeoapifyKey } from '@/lib/maps/geoapify'

/** What the office picker needs from the map. */
export interface OfficeMapHandle {
  /** Move pin + geofence circle; pans (and optionally zooms) the map. */
  setPosition(lat: number, lng: number, zoom?: number): void
  setRadius(meters: number): void
  zoomIn(): void
  zoomOut(): void
  destroy(): void
}

export type TileProvider = 'geoapify' | 'osm'

export interface OfficeMapOptions {
  lat: number
  lng: number
  radius: number
  /** Fired when the user clicks the map or finishes dragging the pin. */
  onPick(lat: number, lng: number): void
  /** Fired once if Geoapify tiles are rejected and the map switches to OpenStreetMap. */
  onTileFallback?(reason: string): void
  /** Abort before the map is built (e.g. the component unmounted while Leaflet was loading). */
  signal?: AbortSignal
}

const BRAND = '#00A57E'
const round7 = (n: number) => parseFloat(n.toFixed(7))
// Single host (OSM no longer recommends a/b/c subdomains); must match img-src in next.config.ts.
const OSM_TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors'
/** Minimum tile failures before we consider switching to OSM. */
const FALLBACK_AFTER_ERRORS = 4

const PIN_HTML = `<div aria-label="Office location" style="width:24px;height:24px;border-radius:50%;background:${BRAND};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;cursor:grab;"><div style="width:6px;height:6px;border-radius:50%;background:#fff;"></div></div>`

export async function createOfficeMap(el: HTMLElement, opts: OfficeMapOptions): Promise<OfficeMapHandle> {
  const L = await import('leaflet')
  // Leaflet refuses a second map on the same element, so a cancelled run must not build one.
  opts.signal?.throwIfAborted()
  const center: [number, number] = [opts.lat, opts.lng]
  // No wheel zoom: inside a scrolling dialog the wheel should scroll the form (zoom via buttons, double-click, pinch).
  const map = L.map(el, { center, zoom: 17, zoomControl: false, scrollWheelZoom: false })

  const osmLayer = () => L.tileLayer(OSM_TILES, { attribution: OSM_ATTRIBUTION, maxZoom: 19 })
  let tiles: TileLayer
  if (hasGeoapifyKey()) {
    const geo = L.tileLayer(geoapifyTileUrl(), { attribution: GEOAPIFY_ATTRIBUTION, maxZoom: 20 })
    let loaded = 0
    let failed = 0
    let switched = false
    geo.on('tileload', () => loaded++)
    geo.on('tileerror', () => {
      // A rejected key returns 401 for every uncached tile, but Geoapify's CDN still serves
      // cached tiles with any key — so judge by the share of failures, not "zero loaded".
      // A flaky connection fails a few tiles among many good ones and stays on Geoapify.
      failed++
      if (switched || failed < FALLBACK_AFTER_ERRORS || failed < loaded) return
      switched = true
      map.removeLayer(geo)
      osmLayer().addTo(map)
      opts.onTileFallback?.('Geoapify refused the map tiles — check the API key and its allowed origins.')
    })
    tiles = geo
  } else {
    tiles = osmLayer()
  }
  tiles.addTo(map)

  const circle = L.circle(center, {
    radius: opts.radius,
    color: BRAND,
    fillColor: BRAND,
    fillOpacity: 0.15,
    weight: 2,
  }).addTo(map)

  const icon = L.divIcon({ className: 'custom-map-pin', html: PIN_HTML, iconSize: [24, 24], iconAnchor: [12, 12] })
  const marker = L.marker(center, { draggable: true, icon, title: 'Drag to move the office location' }).addTo(map)

  const pick = (lat: number, lng: number) => {
    marker.setLatLng([lat, lng])
    circle.setLatLng([lat, lng])
    opts.onPick(round7(lat), round7(lng))
  }
  marker.on('dragend', () => {
    const p = marker.getLatLng()
    pick(p.lat, p.lng)
  })
  map.on('click', (e: LeafletMouseEvent) => pick(e.latlng.lat, e.latlng.lng))

  // The map is created while the dialog animates open; keep the canvas sized to its box.
  const ro = new ResizeObserver(() => map.invalidateSize())
  ro.observe(el)

  return {
    setPosition(lat, lng, zoom) {
      marker.setLatLng([lat, lng])
      circle.setLatLng([lat, lng])
      if (zoom) map.setView([lat, lng], zoom)
      else map.panTo([lat, lng])
    },
    setRadius(r) {
      circle.setRadius(r)
    },
    zoomIn() {
      map.zoomIn()
    },
    zoomOut() {
      map.zoomOut()
    },
    destroy() {
      ro.disconnect()
      map.remove()
    },
  }
}
