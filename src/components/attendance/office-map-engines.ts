/// <reference types="google.maps" />
import type { LeafletMouseEvent } from 'leaflet'
import { GOOGLE_MAP_ID, loadGoogleMaps } from '@/lib/maps/google-maps'

/** What the office picker needs from a map, whichever provider draws it. */
export interface OfficeMapHandle {
  /** Move pin + geofence circle; pans (and optionally zooms) the map. */
  setPosition(lat: number, lng: number, zoom?: number): void
  setRadius(meters: number): void
  zoomIn(): void
  zoomOut(): void
  destroy(): void
}

export interface OfficeMapOptions {
  lat: number
  lng: number
  radius: number
  /** Fired when the user clicks the map or finishes dragging the pin. */
  onPick(lat: number, lng: number): void
}

const BRAND = '#00A57E'
const round7 = (n: number) => parseFloat(n.toFixed(7))

function pinElement(): HTMLDivElement {
  const el = document.createElement('div')
  el.setAttribute('aria-label', 'Office location')
  el.style.cssText = `width:24px;height:24px;border-radius:50%;background:${BRAND};border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;cursor:grab;transform:translateY(50%);`
  const dot = document.createElement('div')
  dot.style.cssText = 'width:6px;height:6px;border-radius:50%;background:#fff;'
  el.appendChild(dot)
  return el
}

/** The map is created while the dialog animates open; keep the canvas sized to its box. */
function watchSize(el: HTMLElement, onResize: () => void) {
  const ro = new ResizeObserver(onResize)
  ro.observe(el)
  return () => ro.disconnect()
}

/** Google maps cannot be torn down; reuse one per container instead of stacking new ones. */
const googleMaps = new WeakMap<HTMLElement, google.maps.Map>()

export async function createGoogleOfficeMap(el: HTMLElement, opts: OfficeMapOptions): Promise<OfficeMapHandle> {
  const g = await loadGoogleMaps()
  const { Map, Circle } = (await g.maps.importLibrary('maps')) as google.maps.MapsLibrary
  const { AdvancedMarkerElement } = (await g.maps.importLibrary('marker')) as google.maps.MarkerLibrary

  const center = { lat: opts.lat, lng: opts.lng }
  let map = googleMaps.get(el)
  if (map) {
    map.setCenter(center)
  } else {
    map = new Map(el, {
      center,
      zoom: 17,
      mapId: GOOGLE_MAP_ID,
      disableDefaultUI: true, // our own zoom buttons match the brand
      clickableIcons: false,
      gestureHandling: 'cooperative', // one-finger scroll moves the dialog, not the map
    })
    googleMaps.set(el, map)
  }
  const gmap = map

  const circle = new Circle({
    map: gmap,
    center,
    radius: opts.radius,
    strokeColor: BRAND,
    strokeWeight: 2,
    fillColor: BRAND,
    fillOpacity: 0.15,
    clickable: false,
  })

  const marker = new AdvancedMarkerElement({
    map: gmap,
    position: center,
    gmpDraggable: true,
    content: pinElement(),
    title: 'Drag to move the office location',
  })

  const pick = (ll: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined) => {
    if (!ll) return
    const lat = typeof ll.lat === 'function' ? ll.lat() : ll.lat
    const lng = typeof ll.lng === 'function' ? ll.lng() : ll.lng
    marker.position = { lat, lng }
    circle.setCenter({ lat, lng })
    opts.onPick(round7(lat), round7(lng))
  }

  const listeners = [
    marker.addListener('dragend', () => pick(marker.position as google.maps.LatLngLiteral)),
    gmap.addListener('click', (e: google.maps.MapMouseEvent) => pick(e.latLng)),
  ]

  return {
    setPosition(lat, lng, zoom) {
      marker.position = { lat, lng }
      circle.setCenter({ lat, lng })
      gmap.panTo({ lat, lng })
      if (zoom) gmap.setZoom(zoom)
    },
    setRadius(r) {
      circle.setRadius(r)
    },
    zoomIn() {
      gmap.setZoom((gmap.getZoom() ?? 17) + 1)
    },
    zoomOut() {
      gmap.setZoom((gmap.getZoom() ?? 17) - 1)
    },
    destroy() {
      listeners.forEach((l) => l.remove())
      marker.map = null
      circle.setMap(null)
    },
  }
}

export async function createLeafletOfficeMap(el: HTMLElement, opts: OfficeMapOptions): Promise<OfficeMapHandle> {
  const L = await import('leaflet')
  const center: [number, number] = [opts.lat, opts.lng]
  const map = L.map(el, { center, zoom: 16, zoomControl: false })

  // Single host (OSM no longer recommends a/b/c subdomains); must match img-src in next.config.ts.
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map)

  const circle = L.circle(center, {
    radius: opts.radius,
    color: BRAND,
    fillColor: BRAND,
    fillOpacity: 0.15,
    weight: 2,
  }).addTo(map)

  const icon = L.divIcon({ className: 'custom-map-pin', html: pinElement().outerHTML, iconSize: [24, 24], iconAnchor: [12, 24] })
  const marker = L.marker(center, { draggable: true, icon }).addTo(map)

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

  const stopWatching = watchSize(el, () => map.invalidateSize())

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
      stopWatching()
      map.remove()
    },
  }
}
