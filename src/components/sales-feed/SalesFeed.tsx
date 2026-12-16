'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Trophy, Wallet, Receipt, X, Radio, BellOff, Bell } from 'lucide-react'
import { formatAED } from '@/lib/money'
import { formatRelativeTime } from '@/lib/date'
import { cn } from '@/lib/utils'
import type { SalesFeedEvent } from './actions'
import { useSalesFeed, useSalesFeedMuted } from './useSalesFeed'

const TOAST_MS = 7000
const MAX_TOASTS = 3

const KIND_META: Record<SalesFeedEvent['kind'], { verb: string; youVerb: string; icon: typeof Trophy }> = {
  admission: { verb: 'closed an admission', youVerb: 'You closed an admission', icon: Trophy },
  repayment: { verb: 'collected an instalment', youVerb: 'You collected an instalment', icon: Wallet },
  other: { verb: 'collected a payment', youVerb: 'You collected a payment', icon: Receipt },
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name

function FeedLine({ event, userId, compact = false }: { event: SalesFeedEvent; userId: string; compact?: boolean }) {
  const meta = KIND_META[event.kind]
  const Icon = meta.icon
  const isMe = event.staffId === userId
  const program = [event.universityName, event.courseName].filter(Boolean).join(' · ')

  return (
    <div className="flex items-start gap-3 min-w-0">
      <div
        className={cn(
          'w-9 h-9 rounded-xl flex items-center justify-center shrink-0',
          event.kind === 'admission' ? 'bg-[#00A57E] text-white' : 'bg-[#E6F6F2] text-[#00805F]'
        )}
      >
        <Icon className="w-4 h-4" aria-hidden="true" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-[#0A0A0A] leading-snug">
          {isMe ? (
            <span className="font-semibold">{meta.youVerb}</span>
          ) : (
            <>
              <span className="font-semibold">{compact ? firstName(event.staffName) : event.staffName}</span>{' '}
              {meta.verb}
            </>
          )}
          {event.amount !== null && (
            <span className="font-semibold text-[#00805F] tabular-nums whitespace-nowrap"> · {formatAED(event.amount)}</span>
          )}
        </p>
        {program && (
          <p className="text-xs text-[#6B7272] truncate mt-0.5" title={program}>
            {program}
          </p>
        )}
      </div>
      {!compact && (
        <time
          dateTime={event.happenedAt}
          className="text-xs text-[#6B7272] whitespace-nowrap tabular-nums shrink-0 pt-0.5"
        >
          {formatRelativeTime(event.happenedAt)}
        </time>
      )}
    </div>
  )
}

/**
 * Kill-feed style pop-ups (top-right on desktop, under the header on mobile).
 * Mounted once in the app shell so it runs on every page.
 */
export function SalesFeedToasts({ userId }: { userId: string }) {
  const [toasts, setToasts] = useState<SalesFeedEvent[]>([])
  const [muted] = useSalesFeedMuted()
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
    clearTimeout(timers.current.get(id))
    timers.current.delete(id)
  }, [])

  const handleNew = useCallback(
    (fresh: SalesFeedEvent[]) => {
      if (muted) return
      // RPC returns newest first; newest goes on top of the stack
      setToasts((prev) => [...fresh, ...prev].slice(0, MAX_TOASTS))
      fresh.forEach((e) => {
        timers.current.set(e.id, setTimeout(() => dismiss(e.id), TOAST_MS))
      })
    },
    [muted, dismiss]
  )

  useSalesFeed({ limit: 10, onNew: handleNew })

  useEffect(() => {
    const map = timers.current
    return () => map.forEach((t) => clearTimeout(t))
  }, [])

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Live team sales"
      className="fixed z-50 pointer-events-none top-[calc(4rem+0.5rem)] inset-x-3 lg:top-4 lg:right-4 lg:left-auto lg:w-[360px] flex flex-col gap-2"
    >
      {toasts.map((event) => (
        <div
          key={event.id}
          className={cn(
            'pointer-events-auto relative rounded-2xl border bg-white p-3 pr-11 shadow-lg',
            'motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-right-8 motion-safe:duration-300',
            event.kind === 'admission' ? 'border-[#00A57E]' : 'border-[#E4E7E7]'
          )}
        >
          <FeedLine event={event} userId={userId} compact />
          <button
            type="button"
            onClick={() => dismiss(event.id)}
            aria-label="Dismiss"
            className="absolute top-1.5 right-1.5 w-9 h-9 flex items-center justify-center rounded-lg text-[#6B7272] hover:bg-[#F5F6F6] hover:text-[#0A0A0A] outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E]"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  )
}

/** Scrollable "Live" list for the Leaderboard page, with the mute switch. */
export function LiveSalesFeedPanel({ userId }: { userId: string }) {
  const { events, loaded } = useSalesFeed({ limit: 15 })
  const [muted, setMuted] = useSalesFeedMuted()

  return (
    <section className="rounded-2xl border border-[#E4E7E7] bg-white" aria-labelledby="live-feed-title">
      <header className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#E4E7E7]">
        <h2 id="live-feed-title" className="flex items-center gap-2 text-sm font-semibold text-[#0A0A0A]">
          <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
            <span className="motion-safe:animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00A57E] opacity-60" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#00A57E]" />
          </span>
          Live team feed
        </h2>
        <button
          type="button"
          onClick={() => setMuted(!muted)}
          aria-pressed={muted}
          className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-[#6B7272] hover:bg-[#F5F6F6] hover:text-[#0A0A0A] outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E]"
        >
          {muted ? <BellOff className="w-4 h-4" aria-hidden="true" /> : <Bell className="w-4 h-4" aria-hidden="true" />}
          {muted ? 'Pop-ups off' : 'Pop-ups on'}
        </button>
      </header>

      {!loaded ? (
        <p className="px-4 py-8 text-center text-sm text-[#6B7272]">Loading…</p>
      ) : events.length === 0 ? (
        <div className="px-4 py-8 text-center">
          <Radio className="w-6 h-6 mx-auto text-[#00A57E]" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-[#0A0A0A]">No sales in the last 7 days</p>
          <p className="text-sm text-[#6B7272]">The next admission will show up here the moment it&apos;s recorded.</p>
        </div>
      ) : (
        <ol className="divide-y divide-[#E4E7E7] max-h-[420px] overflow-y-auto">
          {events.map((event) => (
            <li key={event.id} className="px-4 py-3">
              <FeedLine event={event} userId={userId} />
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
