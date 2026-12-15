'use client'

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getSalesFeedAction, type SalesFeedEvent } from './actions'

const POLL_MS = 60_000
const MUTE_KEY = 'edubridge:sales-feed-muted'
const MUTE_EVENT = 'edubridge:sales-feed-mute-change'

/**
 * Loads the team sales feed and keeps it live.
 * Realtime: listens for INSERTs on `sales_feed_pings` (a content-free signal table),
 * then refetches through the role-aware RPC. Falls back to polling while visible.
 * `onNew` receives events that arrived after the first load (never the backlog).
 */
export function useSalesFeed({
  limit = 20,
  onNew,
}: {
  limit?: number
  onNew?: (events: SalesFeedEvent[]) => void
} = {}) {
  const [events, setEvents] = useState<SalesFeedEvent[]>([])
  const [loaded, setLoaded] = useState(false)
  const seenIds = useRef<Set<string> | null>(null)
  const onNewRef = useRef(onNew)

  useEffect(() => {
    onNewRef.current = onNew
  }, [onNew])

  const refresh = useCallback(async () => {
    const res = await getSalesFeedAction(limit)
    if (!res.success) return
    if (seenIds.current === null) {
      // First load: remember the backlog, don't announce it
      seenIds.current = new Set(res.events.map((e) => e.id))
    } else {
      const fresh = res.events.filter((e) => !seenIds.current!.has(e.id))
      fresh.forEach((e) => seenIds.current!.add(e.id))
      if (fresh.length > 0) onNewRef.current?.(fresh)
    }
    setEvents(res.events)
    setLoaded(true)
  }, [limit])

  useEffect(() => {
    let debounce: ReturnType<typeof setTimeout> | undefined
    const scheduleRefresh = () => {
      clearTimeout(debounce)
      debounce = setTimeout(() => void refresh(), 400)
    }

    // Initial load from a callback (not synchronously in the effect body)
    debounce = setTimeout(() => void refresh(), 0)

    const supabase = createClient()
    let channel: ReturnType<typeof supabase.channel> | null = null
    try {
      channel = supabase
        .channel(`sales-feed-${Math.random().toString(36).slice(2, 8)}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'sales_feed_pings' }, scheduleRefresh)
      channel.subscribe()
    } catch (err) {
      console.warn('Sales feed realtime unavailable, polling only:', err)
    }

    const poll = setInterval(() => {
      if (document.visibilityState === 'visible') void refresh()
    }, POLL_MS)
    const onVisible = () => {
      if (document.visibilityState === 'visible') scheduleRefresh()
    }
    document.addEventListener('visibilitychange', onVisible)

    return () => {
      clearTimeout(debounce)
      clearInterval(poll)
      document.removeEventListener('visibilitychange', onVisible)
      if (channel) supabase.removeChannel(channel)
    }
  }, [refresh])

  return { events, loaded }
}

const subscribeMute = (cb: () => void) => {
  window.addEventListener(MUTE_EVENT, cb)
  window.addEventListener('storage', cb)
  return () => {
    window.removeEventListener(MUTE_EVENT, cb)
    window.removeEventListener('storage', cb)
  }
}

/** Per-device "mute pop-ups" preference (the feed list itself stays visible). */
export function useSalesFeedMuted() {
  const muted = useSyncExternalStore(
    subscribeMute,
    () => window.localStorage.getItem(MUTE_KEY) === '1',
    () => false
  )
  const setMuted = (value: boolean) => {
    window.localStorage.setItem(MUTE_KEY, value ? '1' : '0')
    window.dispatchEvent(new Event(MUTE_EVENT))
  }
  return [muted, setMuted] as const
}
