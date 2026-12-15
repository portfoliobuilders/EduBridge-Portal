'use client'

import React, { useEffect, useState, useSyncExternalStore } from 'react'
import { Download, Share, PlusSquare, X } from 'lucide-react'

/**
 * "Add EduBridge to your home screen" helper.
 * - Android / Chrome / Edge: uses the browser's `beforeinstallprompt` for a one-tap install.
 * - iPhone / iPad Safari: no install API exists, so show the 2-step Share → Add to Home Screen hint.
 * - Hidden when already running as an installed app, on desktop browsers without a prompt,
 *   or after the user dismisses it (remembered in localStorage).
 */

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const DISMISS_KEY = 'edubridge:install-hint-dismissed'

const noopSubscribe = () => () => {}

const getPlatform = (): 'standalone' | 'ios' | 'other' => {
  const nav = window.navigator as Navigator & { standalone?: boolean }
  if (window.matchMedia('(display-mode: standalone)').matches || nav.standalone) return 'standalone'
  const ua = nav.userAgent
  const isIos = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Macintosh') && nav.maxTouchPoints > 1)
  return isIos ? 'ios' : 'other'
}

const getDismissed = () => window.localStorage.getItem(DISMISS_KEY) === '1'

export function InstallAppCard({ visible = true }: { visible?: boolean }) {
  const platform = useSyncExternalStore(noopSubscribe, getPlatform, () => 'standalone' as const)
  const storedDismissed = useSyncExternalStore(noopSubscribe, getDismissed, () => true)
  const [dismissed, setDismissed] = useState(false)
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvent(e as BeforeInstallPromptEvent)
    }
    const onInstalled = () => setInstallEvent(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!visible || platform === 'standalone' || dismissed || storedDismissed) return null
  if (platform === 'other' && !installEvent) return null

  const handleDismiss = () => {
    window.localStorage.setItem(DISMISS_KEY, '1')
    setDismissed(true)
  }

  const handleInstall = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    await installEvent.userChoice
    setInstallEvent(null)
  }

  return (
    <div className="lg:hidden mb-4 relative rounded-2xl border border-[#CCEDE5] bg-[#E6F6F2] p-4 pr-12">
      <button
        type="button"
        onClick={handleDismiss}
        aria-label="Hide this tip"
        className="absolute top-2 right-2 w-10 h-10 flex items-center justify-center rounded-xl text-[#00805F] hover:bg-[#CCEDE5] outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E]"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
      <p className="text-sm font-semibold text-[#0A0A0A]">Use EduBridge like an app</p>

      {platform === 'ios' ? (
        <ol className="mt-2 space-y-1.5 text-sm text-[#0A0A0A]">
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#00A57E] text-white text-xs font-semibold flex items-center justify-center shrink-0">1</span>
            Tap <Share className="w-4 h-4 text-[#00805F]" aria-label="Share" /> Share in Safari
          </li>
          <li className="flex items-center gap-2">
            <span className="w-5 h-5 rounded-full bg-[#00A57E] text-white text-xs font-semibold flex items-center justify-center shrink-0">2</span>
            Choose <PlusSquare className="w-4 h-4 text-[#00805F]" aria-hidden="true" /> <strong className="font-semibold">Add to Home Screen</strong>
          </li>
        </ol>
      ) : (
        <>
          <p className="mt-1 text-sm text-[#6B7272]">Add it to your home screen — opens full-screen, no app store needed.</p>
          <button
            type="button"
            onClick={handleInstall}
            className="mt-3 inline-flex items-center gap-2 h-11 px-4 rounded-xl bg-[#00A57E] hover:bg-[#00805F] text-white text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-2"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Install app
          </button>
        </>
      )}
    </div>
  )
}
