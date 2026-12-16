import React from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface BreadcrumbItem {
  label: string
  /** Omit for the current page (always the last item). */
  href?: string
}

/**
 * Location trail for nested pages, e.g. Admin › Staff › Joe Tom.
 *
 * - ≥768px: full trail; ancestors are links, the last item is the current page.
 * - <768px: collapses to a single "‹ Parent" back link (the nearest linked ancestor),
 *   because a full trail does not fit at 375px and staff mostly need "go up one level".
 * - Every link has a ≥44px tap target. Hidden when printing.
 *
 * Server-component friendly: no hooks, so pages pass the record name they already loaded.
 */
export function Breadcrumbs({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  if (items.length === 0) return null
  const parent = [...items.slice(0, -1)].reverse().find((i) => i.href)

  return (
    <nav aria-label="Breadcrumb" className={cn('-mt-2 mb-1 print:hidden', className)}>
      {/* Mobile: single back link */}
      {parent?.href && (
        <Link
          href={parent.href}
          className="md:hidden -ml-2 inline-flex min-h-11 max-w-full items-center gap-1 rounded-xl px-2 text-sm font-medium text-[#00805F] transition-colors hover:bg-[#E6F6F2] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E]"
        >
          <ChevronLeft className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">{parent.label}</span>
        </Link>
      )}

      {/* Desktop: full trail */}
      <ol className="hidden md:flex min-w-0 flex-wrap items-center text-sm text-[#6B7272]">
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <li key={`${index}-${item.label}`} className="flex min-w-0 items-center">
              {index > 0 && <ChevronRight className="mx-0.5 h-4 w-4 shrink-0 text-[#6B7272]/60" aria-hidden />}
              {isLast || !item.href ? (
                <span
                  aria-current={isLast ? 'page' : undefined}
                  className={cn(
                    'inline-flex min-h-11 items-center truncate px-1.5 max-w-[320px]',
                    isLast && 'font-semibold text-[#0A0A0A]'
                  )}
                >
                  {item.label}
                </span>
              ) : (
                <Link
                  href={item.href}
                  className="inline-flex min-h-11 items-center truncate rounded-lg px-1.5 max-w-[220px] transition-colors hover:text-[#00805F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E]"
                >
                  {item.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
