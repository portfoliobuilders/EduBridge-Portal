'use client'

import React, { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Loader2, MapPin, Navigation, Search, ZoomIn, ZoomOut } from 'lucide-react'
// Bundled, not fetched from a CDN: the site CSP (style-src 'self') blocks external stylesheets.
import 'leaflet/dist/leaflet.css'
import { cn } from '@/lib/utils'
import {
  describeGeocodeError,
  geocodeAddress,
  hasGoogleMapsKey,
  onGoogleMapsAuthFailure,
  reverseGeocode,
} from '@/lib/maps/google-maps'
import {
  createGoogleOfficeMap,
  createLeafletOfficeMap,
  type OfficeMapHandle,
} from './office-map-engines'

type Provider = 'google' | 'osm'

interface OfficeMapPickerProps {
  latitude: number
  longitude: number
  radiusMeters: number
  onChange: (coords: { lat: number; lng: number; radiusM: number }) => void
  /** Current "Physical Address" text — used by "Find on map". */
  address?: string
  /** Called with Google's street address after a search or when the pin moves and the address is empty. */
  onAddressResolved?: (address: string) => void
}

const GPS_ERROR = 'Location needs a secure (https) connection and permission. Allow location in your browser and try again.'

export function OfficeMapPicker({
  latitude,
  longitude,
  radiusMeters,
  onChange,
  address = '',
  onAddressResolved,
}: OfficeMapPickerProps) {
  // One container per engine. Google's map can't be destroyed and keeps touching its DOM,
  // so after a fallback its container is hidden, never emptied or reused.
  const googleRef = useRef<HTMLDivElement>(null)
  const osmRef = useRef<HTMLDivElement>(null)
  const handleRef = useRef<OfficeMapHandle | null>(null)
  /** Last position the map itself produced, so the sync effect doesn't re-pan after every tap. */
  const lastPicked = useRef<{ lat: number; lng: number } | null>(null)

  const [provider, setProvider] = useState<Provider>(() => (hasGoogleMapsKey() ? 'google' : 'osm'))
  const [mapReady, setMapReady] = useState(false)
  const [fallbackReason, setFallbackReason] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)
  const [searching, setSearching] = useState(false)
  const [notice, setNotice] = useState<{ tone: 'error' | 'info'; text: string } | null>(null)

  // Latest values for handlers bound once at map creation.
  const latest = useRef({ radiusMeters, address, onChange, onAddressResolved })
  useEffect(() => {
    latest.current = { radiusMeters, address, onChange, onAddressResolved }
  }, [radiusMeters, address, onChange, onAddressResolved])

  const fallBackToOsm = (reason: string) => {
    setFallbackReason(reason)
    setProvider('osm')
  }

  /** Pin moved by the user → report coords; if no address typed yet, suggest Google's. */
  const handlePick = (lat: number, lng: number) => {
    const { onChange: report, radiusMeters: r } = latest.current
    lastPicked.current = { lat, lng }
    report({ lat, lng, radiusM: r })
    void fillAddressIfEmpty(lat, lng)
  }

  async function fillAddressIfEmpty(lat: number, lng: number) {
    const { address: current, onAddressResolved: fill } = latest.current
    if (provider !== 'google' || !fill || current.trim()) return
    const found = await reverseGeocode(lat, lng)
    if (found && !latest.current.address.trim()) fill(found)
  }

  // Create the map for the active provider.
  useEffect(() => {
    const el = provider === 'google' ? googleRef.current : osmRef.current
    if (!el) return
    let cancelled = false
    setMapReady(false)

    const create = provider === 'google' ? createGoogleOfficeMap : createLeafletOfficeMap
    create(el, {
      lat: latitude || 25.276987,
      lng: longitude || 55.334587,
      radius: latest.current.radiusMeters,
      onPick: handlePick,
    })
      .then((handle) => {
        if (cancelled) return handle.destroy()
        handleRef.current = handle
        setMapReady(true)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (provider === 'google') {
          fallBackToOsm(err instanceof Error ? err.message : 'Google Maps failed to load')
        } else {
          setNotice({ tone: 'error', text: 'The map could not load. You can still save the office.' })
        }
      })

    const unsubscribe =
      provider === 'google'
        ? onGoogleMapsAuthFailure(() =>
            fallBackToOsm('Google rejected the API key (check it is enabled for Maps JavaScript API and allowed for this website).')
          )
        : () => {}

    return () => {
      cancelled = true
      unsubscribe()
      handleRef.current?.destroy()
      handleRef.current = null
    }
    // Recreate only when the provider changes; position/radius sync below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [provider])

  useEffect(() => {
    handleRef.current?.setRadius(radiusMeters)
  }, [radiusMeters, mapReady])

  useEffect(() => {
    const p = lastPicked.current
    if (p && Math.abs(p.lat - latitude) < 1e-7 && Math.abs(p.lng - longitude) < 1e-7) return
    handleRef.current?.setPosition(latitude, longitude)
  }, [latitude, longitude, mapReady])

  const handleUseCurrentLocation = () => {
    if (!window.isSecureContext || !navigator.geolocation) {
      setNotice({ tone: 'error', text: GPS_ERROR })
      return
    }
    setLocating(true)
    setNotice(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false)
        const lat = parseFloat(pos.coords.latitude.toFixed(7))
        const lng = parseFloat(pos.coords.longitude.toFixed(7))
        handleRef.current?.setPosition(lat, lng, 17)
        handlePick(lat, lng)
        if (pos.coords.accuracy > 100) {
          setNotice({
            tone: 'info',
            text: `Your device located you to within ${Math.round(pos.coords.accuracy)} m. Drag the pin onto the exact building.`,
          })
        }
      },
      (err) => {
        setLocating(false)
        setNotice({ tone: 'error', text: err.code === err.PERMISSION_DENIED ? GPS_ERROR : `Location failed: ${err.message}` })
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    )
  }

  const handleFindAddress = async () => {
    const query = address.trim()
    if (!query) {
      setNotice({ tone: 'info', text: 'Type the office address above first, then tap “Find on map”.' })
      return
    }
    setSearching(true)
    setNotice(null)
    try {
      const hit = await geocodeAddress(query)
      if (!hit) {
        setNotice({ tone: 'info', text: 'No match for that address. Add the area or city, or drag the pin instead.' })
        return
      }
      handleRef.current?.setPosition(hit.lat, hit.lng, 17)
      lastPicked.current = { lat: hit.lat, lng: hit.lng }
      latest.current.onChange({ lat: hit.lat, lng: hit.lng, radiusM: latest.current.radiusMeters })
      setNotice({ tone: 'info', text: `Found: ${hit.formattedAddress}. Drag the pin if the entrance is elsewhere.` })
    } catch (err) {
      setNotice({ tone: 'error', text: describeGeocodeError(err) })
    } finally {
      setSearching(false)
    }
  }

  const actionBtn =
    'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1'

  return (
    <div className="space-y-3">
      {/* Actions */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="flex items-center gap-1.5 text-xs text-[#6B7272]">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#00A57E]" aria-hidden />
          Tap the map or drag the pin to set the office centre
        </p>
        <div className={cn('grid gap-2', provider === 'google' ? 'grid-cols-2' : 'grid-cols-1', 'sm:flex')}>
          {provider === 'google' && (
            <button
              type="button"
              onClick={handleFindAddress}
              disabled={searching || !mapReady}
              className={cn(actionBtn, 'border-[#E4E7E7] bg-white text-[#0A0A0A] hover:bg-[#F5F6F6]')}
            >
              {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
              Find on map
            </button>
          )}
          <button
            type="button"
            onClick={handleUseCurrentLocation}
            disabled={locating || !mapReady}
            className={cn(actionBtn, 'border-[#00A57E]/30 text-[#00805F] hover:bg-[#E6F6F2]')}
          >
            {locating ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Navigation className="h-4 w-4" aria-hidden />}
            {locating ? 'Locating…' : 'Use my location'}
          </button>
        </div>
      </div>

      {notice && (
        <p
          role={notice.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'rounded-lg border p-2.5 text-xs leading-relaxed',
            notice.tone === 'error'
              ? 'border-[#C53030]/30 bg-[#C53030]/5 text-[#C53030]'
              : 'border-[#CCEDE5] bg-[#E6F6F2] text-[#00805F]'
          )}
        >
          {notice.text}
        </p>
      )}

      {fallbackReason && (
        <p className="flex items-start gap-2 rounded-lg border border-[#B7791F]/30 bg-[#B7791F]/10 p-2.5 text-xs leading-relaxed text-[#8A5A14]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
          <span>
            Google Maps is unavailable, so this map uses OpenStreetMap and address search is off. {fallbackReason}
          </span>
        </p>
      )}

      {/* Map */}
      <div className="relative h-[300px] w-full overflow-hidden rounded-xl border border-[#E4E7E7] bg-[#F5F6F6] sm:h-[340px]">
        <div ref={googleRef} className={cn('z-0 h-full w-full', provider !== 'google' && 'hidden')} />
        <div ref={osmRef} className={cn('z-0 h-full w-full', provider !== 'osm' && 'hidden')} />

        {!mapReady && (
          <div className="absolute inset-0 z-10 flex items-center justify-center gap-2 text-xs text-[#6B7272]">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Loading map…
          </div>
        )}

        {/* Legend */}
        <div className="pointer-events-none absolute left-3 top-3 z-[500] flex items-center gap-2 rounded-lg border border-[#E4E7E7] bg-white/95 px-3 py-1.5 text-xs font-medium text-[#0A0A0A] shadow-sm">
          <span className="h-2.5 w-2.5 rounded-full bg-[#00A57E]" aria-hidden />
          <span className="tabular-nums">{radiusMeters} m geofence</span>
        </div>

        {/* Zoom (44px targets) */}
        <div className="absolute bottom-3 right-3 z-[500] flex flex-col overflow-hidden rounded-xl border border-[#E4E7E7] bg-white shadow-md">
          <button
            type="button"
            onClick={() => handleRef.current?.zoomIn()}
            className="flex h-11 w-11 items-center justify-center text-[#0A0A0A] hover:bg-[#F5F6F6]"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" aria-hidden />
          </button>
          <div className="h-px bg-[#E4E7E7]" />
          <button
            type="button"
            onClick={() => handleRef.current?.zoomOut()}
            className="flex h-11 w-11 items-center justify-center text-[#0A0A0A] hover:bg-[#F5F6F6]"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between text-xs tabular-nums text-[#6B7272]">
        <span>
          {latitude.toFixed(6)}, {longitude.toFixed(6)}
        </span>
        <span>{provider === 'google' ? 'Google Maps' : 'OpenStreetMap'}</span>
      </div>
    </div>
  )
}
