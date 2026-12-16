'use client'

import React, { useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BookOpen, UserCog, Settings as SettingsIcon, LayoutDashboard, FileSpreadsheet, Clock, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import { activeAdminTab, ADMIN_TABS } from './admin-tabs'

const ICONS: Record<string, typeof Clock> = {
  '/admin': LayoutDashboard,
  '/admin/attendance': Clock,
  '/admin/payroll': Wallet,
  '/admin/programs': BookOpen,
  '/admin/programs/import': FileSpreadsheet,
  '/admin/staff': UserCog,
  '/admin/settings': SettingsIcon,
}

/** Admin tab bar. Rendered once by app/(app)/admin/layout.tsx for every admin page. */
export function AdminNav() {
  const pathname = usePathname()
  const active = activeAdminTab(pathname)
  const activeRef = useRef<HTMLAnchorElement>(null)

  // On phones the bar scrolls sideways; keep the current tab in view.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [active])

  return (
    <nav
      aria-label="Admin sections"
      className="-mx-4 px-4 sm:mx-0 sm:px-0 mb-6 flex items-center gap-1 overflow-x-auto border-b border-border pb-2 scrollbar-none print:hidden"
    >
      {ADMIN_TABS.map((tab) => {
        const Icon = ICONS[tab.href]
        const isActive = tab.href === active
        return (
          <Link
            key={tab.href}
            href={tab.href}
            ref={isActive ? activeRef : undefined}
            aria-current={isActive ? 'page' : undefined}
            className={cn(
              'flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-sm font-medium transition-colors',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] focus-visible:ring-offset-1',
              isActive
                ? 'bg-primary text-white shadow-xs'
                : 'text-muted-foreground hover:bg-[#E6F6F2] hover:text-[#00805F]'
            )}
          >
            {Icon && <Icon className="h-4 w-4" aria-hidden />}
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
