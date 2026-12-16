'use client' // Error boundaries must be Client Components

import { useEffect } from 'react'
import Link from 'next/link'
import { AlertTriangle, RotateCcw, Home } from 'lucide-react'

// Installed (home-screen) app has no browser back button, so always offer a way out.
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="max-w-md mx-auto mt-10 rounded-2xl border border-[#E4E7E7] bg-white p-6 text-center">
      <div className="mx-auto w-12 h-12 rounded-xl bg-[#B7791F]/10 text-[#B7791F] flex items-center justify-center">
        <AlertTriangle className="w-6 h-6" aria-hidden="true" />
      </div>
      <h1 className="mt-4 text-lg font-semibold text-[#0A0A0A]">This page didn&apos;t load</h1>
      <p className="mt-1 text-sm text-[#6B7272]">
        Check your internet connection and try again. Nothing you saved has been lost.
      </p>
      <div className="mt-5 flex flex-col sm:flex-row gap-2 justify-center">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#00A57E] hover:bg-[#00805F] text-white text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-2"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          Try again
        </button>
        <Link
          href="/"
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-[#E4E7E7] bg-white text-sm font-medium text-[#0A0A0A] hover:bg-[#F5F6F6] outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E]"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          Go to Home
        </Link>
      </div>
    </div>
  )
}
