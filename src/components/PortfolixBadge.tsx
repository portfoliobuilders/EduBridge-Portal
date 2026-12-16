'use client'

import React from 'react'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PortfolixBadgeProps {
  className?: string
  compact?: boolean
}

export function PortfolixBadge({ className, compact = false }: PortfolixBadgeProps) {
  return (
    <a
      href="https://portfolix.tech/"
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Designed and Developed by Portfolix Tech"
      className={cn(
        'inline-flex items-center gap-3 rounded-full border border-[#E4E7E7] bg-white px-3.5 py-1.5 shadow-2xs hover:border-[#00A57E] hover:shadow-xs transition-all group',
        compact && 'px-3 py-1 gap-2.5',
        className
      )}
    >
      <div className="text-left leading-none">
        <span className="block text-[8px] font-semibold uppercase tracking-[0.14em] text-[#6B7272]">
          Designed &amp; Developed By
        </span>
        <span className="mt-0.5 block text-[11px] font-bold text-[#0A0A0A]">
          Portfolix Tech
        </span>
      </div>

      <span className="h-5 w-px bg-[#E4E7E7]" aria-hidden />

      <Image
        src="/brand/portfolix-tech-dark.png"
        alt="Portfolix Tech"
        width={56}
        height={24}
        className="h-4 w-auto object-contain"
      />

      <span
        className="w-6 h-6 rounded-full bg-[#00A57E] group-hover:bg-[#00805F] text-white flex items-center justify-center transition-transform group-hover:translate-x-0.5 shrink-0"
        aria-hidden
      >
        <ArrowRight className="w-3 h-3" />
      </span>
    </a>
  )
}
