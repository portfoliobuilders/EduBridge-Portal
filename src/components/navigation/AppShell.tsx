'use client'

import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import {
  Home,
  Users,
  Plus,
  FileBarChart,
  ShieldCheck,
  Search,
  LogOut,
  KeyRound,
  ChevronRight,
  User,
  Bell,
  Trophy,
  Clock,
  Wallet,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { RoleBadge } from '@/components/RoleBadge'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { GlobalSearchDialog } from '@/components/GlobalSearchDialog'
import { NotificationBell } from '@/components/notifications/NotificationBell'
import { UserAvatar } from '@/components/UserAvatar'
import { PortfolixBadge } from '@/components/PortfolixBadge'
import { InstallAppCard } from '@/components/pwa/InstallAppCard'
import { SalesFeedToasts } from '@/components/sales-feed/SalesFeed'
import { HomePunchCard } from '@/components/attendance/HomePunchCard'
import { CelebrantTopStrip } from '@/components/celebrations/CelebrantTopStrip'
import { CelebrationBanner } from '@/components/celebrations/CelebrationBanner'
import type { CelebrationPerson } from '@/components/celebrations/actions'
import { cn } from '@/lib/utils'
import { activeNavHref } from './active-nav'
import type { Profile } from '@/lib/auth'

export function AppShell({
  profile,
  initialCelebrations = [],
  children,
}: {
  profile: Profile
  initialCelebrations?: CelebrationPerson[]
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [searchOpen, setSearchOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [isAnyModalOpen, setIsAnyModalOpen] = useState(false)
  const isAdminOrAbove =
    profile.role === 'super_admin' || profile.role === 'admin' || profile.role === 'owner'
  const isSuperAdmin = profile.role === 'super_admin' || profile.role === 'owner'

  const enrichedCelebrations: CelebrationPerson[] = useMemo(() => {
    return initialCelebrations.map((c: CelebrationPerson) => ({
      ...c,
      is_self: c.user_id === profile.id,
    }))
  }, [initialCelebrations, profile.id])

  const selfCelebration = enrichedCelebrations.find((c: CelebrationPerson) => c.is_self) || null

  // Cmd+K / Ctrl+K keyboard shortcut for Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  // Global "N" keyboard shortcut to open New Receipt (when not typing in form inputs)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          (activeEl as HTMLElement).isContentEditable)
      ) {
        return
      }

      if (e.key === 'n' || e.key === 'N') {
        if (!e.metaKey && !e.ctrlKey && !e.altKey) {
          e.preventDefault()
          router.push('/receipts/new')
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [router])

  // Track any sheet/modal open in the DOM to hide the mobile FAB
  useEffect(() => {
    const checkModals = () => {
      const modalEl = document.querySelector(
        '[data-slot="sheet-content"], [data-slot="dialog-content"], [role="dialog"]'
      )
      setIsAnyModalOpen(!!modalEl)
    }

    const observer = new MutationObserver(checkModals)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
    })
    return () => observer.disconnect()
  }, [])

  const desktopNavItems = [
    { href: '/', label: 'Home', icon: Home },
    { href: '/candidates', label: 'Candidates', icon: Users },
    { href: isSuperAdmin ? '/admin/attendance' : '/attendance', label: 'Attendance', icon: Clock },
    { href: '/leaderboard', label: 'Leaderboard', icon: Trophy },
    { href: '/reports', label: 'Reports', icon: FileBarChart },
    { href: '/payslips', label: 'Payslips', icon: Wallet },
    ...(isAdminOrAbove ? [{ href: '/admin', label: 'Admin', icon: ShieldCheck }] : []),
  ]
  const activeDesktopHref = activeNavHref(
    pathname,
    desktopNavItems.map((i) => i.href)
  )

  return (
    <div className="min-h-screen overflow-x-clip flex flex-col lg:flex-row bg-[#F5F6F6] print:block print:min-h-0 print:bg-white">
      <GlobalSearchDialog open={searchOpen} onOpenChange={setSearchOpen} />

      {/* Desktop Left Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-[#E4E7E7] shrink-0 fixed inset-y-0 z-30 print:hidden!">
        <CelebrantTopStrip celebration={selfCelebration} />

        {/* Logo & Notification Bell */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-[#E4E7E7] shrink-0">
          <Link href="/" className="inline-flex items-center">
            <Image
              src="/brand/edubridge-logo-color.svg"
              alt="EduBridge Portal"
              width={748}
              height={518}
              priority
              className="h-8 w-auto object-contain"
            />
          </Link>
          <NotificationBell userId={profile.id} />
        </div>

        {/* Global Search Button */}
        <div className="px-4 py-3 shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs text-[#6B7272] bg-[#F5F6F6] hover:bg-[#EAEAEA] rounded-xl border border-[#E4E7E7] transition-colors"
          >
            <span className="flex items-center gap-2">
              <Search className="w-3.5 h-3.5 text-[#6B7272]" />
              Quick search...
            </span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-white px-1.5 font-mono text-[10px] font-medium text-[#6B7272]">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Navigation Links (Scrollable area) */}
        <nav className="flex-1 overflow-y-auto px-3 space-y-1 py-1">
          {desktopNavItems.map((item) => {
            const Icon = item.icon
            const isActive = item.href === activeDesktopHref

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-[#E6F6F2] text-[#00805F] font-semibold'
                    : 'text-[#0A0A0A] hover:bg-[#F5F6F6] hover:text-[#00A57E]'
                )}
              >
                <Icon
                  className={cn(
                    'w-4 h-4',
                    isActive ? 'text-[#00805F]' : 'text-[#6B7272]'
                  )}
                />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {/* Sticky Footer: Divider -> "+ New Receipt [N]" button -> Divider -> User Card */}
        <div className="shrink-0 p-4 border-t border-[#E4E7E7] bg-white space-y-3">
          <Link
            href="/receipts/new"
            className="flex items-center justify-between w-full py-2.5 px-4 rounded-xl bg-[#00A57E] hover:bg-[#00805F] text-white text-sm font-semibold shadow-xs transition-all group"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              New Receipt
            </span>
            <kbd className="pointer-events-none inline-flex h-5 select-none items-center justify-center rounded bg-white/20 px-1.5 font-mono text-[11px] font-bold text-white group-hover:bg-white/30">
              N
            </kbd>
          </Link>

          <div className="border-t border-[#E4E7E7] pt-3">
            <div className="flex items-start justify-between gap-2">
              <Link
                href="/profile"
                aria-current={pathname?.startsWith('/profile') ? 'page' : undefined}
                className={`flex items-center gap-2.5 min-w-0 flex-1 rounded-xl -m-1.5 p-1.5 transition-colors group outline-none focus-visible:ring-2 focus-visible:ring-[#00A57E] ${
                  pathname?.startsWith('/profile') ? 'bg-[#E6F6F2]' : 'hover:bg-[#F5F6F6]'
                }`}
                title="Your profile & preferences"
              >
                <div className="relative shrink-0">
                  <UserAvatar
                    name={profile.full_name}
                    avatarUrl={profile.avatar_url}
                    gender={profile.gender}
                    size={36}
                    className="ring-2 ring-[#E6F6F2] text-xs"
                  />
                  {selfCelebration && (
                    <span
                      className="absolute -bottom-0.5 -right-0.5 text-[10px]"
                      title={selfCelebration.kind === 'birthday' ? 'Birthday today' : 'Anniversary today'}
                    >
                      {selfCelebration.kind === 'birthday' ? '🎂' : '🏆'}
                    </span>
                  )}
                </div>
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-semibold text-[#0A0A0A] leading-snug truncate group-hover:text-[#00A57E]">
                    {profile.full_name}
                  </span>
                  {profile.job_title && (
                    <span className="text-[11px] text-[#6B7272] font-medium leading-tight truncate">
                      {profile.job_title}
                    </span>
                  )}
                  <div className="mt-1 flex items-center">
                    <RoleBadge role={profile.role} />
                  </div>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => setLogoutDialogOpen(true)}
                className="h-8 w-8 shrink-0 flex items-center justify-center text-[#6B7272] hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
            <div className="text-[10px] text-[#6B7272]/80 flex items-center justify-between mt-2">
              <span>Dubai, UAE</span>
              <span>v1.0.0</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen print:block print:min-h-0 print:pl-0!">
        <div className="print:hidden">
          <CelebrantTopStrip celebration={selfCelebration} />
        </div>

        {/* Mobile Top Header (< 1024px): Logo + Notifications + Search */}
        <header className="lg:hidden print:hidden! h-16 bg-white border-b border-[#E4E7E7] px-[max(1rem,env(safe-area-inset-left))] flex items-center justify-between sticky top-0 z-20">
          <Link href="/" className="inline-flex items-center">
            <Image
              src="/brand/edubridge-logo-color.svg"
              alt="EduBridge Portal"
              width={748}
              height={518}
              priority
              className="h-8 w-auto object-contain"
            />
          </Link>

          <div className="flex items-center gap-1.5">
            <NotificationBell userId={profile.id} />
            <Button
              variant="outline"
              size="icon"
              onClick={() => setSearchOpen(true)}
              className="h-9 w-9 rounded-xl border-[#E4E7E7] text-[#6B7272]"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {/* Global Celebration Banner for colleagues */}
        <div className="print:hidden">
          <CelebrationBanner celebrations={enrichedCelebrations} />
        </div>

        {/* Page Children (mobile padded for bottom nav + FAB) */}
        {/* Live team sales pop-ups ("kill feed"), on every page */}
        <div className="print:hidden">
          <SalesFeedToasts userId={profile.id} />
        </div>

        <main className="flex-1 min-w-0 overflow-x-hidden flex flex-col p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto pb-28 lg:pb-8 print:p-0! print:max-w-none">
          {/* Listener mounted on every page (install prompt fires once per load); card shows on Home only */}
          <InstallAppCard visible={pathname === '/'} />
          <div className="flex-1">{children}</div>
          <footer className="mt-10 pt-5 border-t border-[#E4E7E7]/70 flex justify-center sm:justify-end print:hidden!">
            <PortfolixBadge compact />
          </footer>
        </main>

        {/* Mobile Bottom Navigation (< 1024px): 2 + FAB + 2 Layout */}
        <nav className="lg:hidden print:hidden! fixed bottom-0 inset-x-0 bg-white border-t border-[#E4E7E7] z-30 pb-[env(safe-area-inset-bottom)] h-[calc(4rem+env(safe-area-inset-bottom))] box-border flex items-center justify-around px-[max(0.5rem,env(safe-area-inset-left))]">
          {/* 1. Home */}
          <Link
            href="/"
            className={cn(
              'min-h-[48px] min-w-[48px] flex flex-col items-center justify-center py-1 px-2 text-[10px] transition-colors',
              pathname === '/'
                ? 'text-[#00A57E] font-semibold'
                : 'text-[#6B7272] hover:text-[#0A0A0A]'
            )}
          >
            <Home className="w-5 h-5 mb-0.5" />
            Home
          </Link>

          {/* 2. Candidates */}
          <Link
            href="/candidates"
            className={cn(
              'min-h-[48px] min-w-[48px] flex flex-col items-center justify-center py-1 px-2 text-[10px] transition-colors',
              pathname.startsWith('/candidates')
                ? 'text-[#00A57E] font-semibold'
                : 'text-[#6B7272] hover:text-[#0A0A0A]'
            )}
          >
            <Users className="w-5 h-5 mb-0.5" />
            Candidates
          </Link>

          {/* 3. Center FAB (56px circle, #00A57E, white +, hidden if modal/sheet open or on /receipts/new) */}
          <div className="relative min-w-[56px] flex items-center justify-center">
            {!isAnyModalOpen && !accountOpen && pathname !== '/receipts/new' && (
              <Link
                href="/receipts/new"
                aria-label="New receipt"
                title="New receipt"
                className="w-14 h-14 rounded-full bg-[#00A57E] hover:bg-[#00805F] text-white shadow-lg shadow-[#00A57E]/25 flex items-center justify-center absolute -top-7 border-4 border-white active:scale-95 transition-transform"
              >
                <Plus className="w-7 h-7 stroke-[2.5]" />
              </Link>
            )}
          </div>

          {/* 4. Reports */}
          <Link
            href="/reports"
            className={cn(
              'min-h-[48px] min-w-[48px] flex flex-col items-center justify-center py-1 px-2 text-[10px] transition-colors',
              pathname.startsWith('/reports')
                ? 'text-[#00A57E] font-semibold'
                : 'text-[#6B7272] hover:text-[#0A0A0A]'
            )}
          >
            <FileBarChart className="w-5 h-5 mb-0.5" />
            Reports
          </Link>

          {/* 5. Account */}
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            className={cn(
              'min-h-[48px] min-w-[48px] flex flex-col items-center justify-center py-1 px-2 text-[10px] transition-colors',
              accountOpen
                ? 'text-[#00A57E] font-semibold'
                : 'text-[#6B7272] hover:text-[#0A0A0A]'
            )}
          >
            <User className="w-5 h-5 mb-0.5" />
            Account
          </button>
        </nav>
      </div>

      {/* Account Bottom Sheet */}
      <Sheet open={accountOpen} onOpenChange={setAccountOpen}>
        <SheetContent
          side="bottom"
          className="rounded-t-3xl border-t border-[#E4E7E7] bg-white p-6 pb-10 max-w-lg mx-auto"
        >
          <SheetHeader className="pb-4 border-b border-[#E4E7E7] text-left">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#E6F6F2] text-[#00A57E] flex items-center justify-center font-bold text-lg">
                {profile.full_name?.charAt(0) || 'U'}
              </div>
              <div className="flex flex-col min-w-0">
                <SheetTitle className="text-base font-bold text-[#0A0A0A]">
                  {profile.full_name}
                </SheetTitle>
                {profile.job_title && (
                  <p className="text-xs text-[#6B7272] font-medium mt-0.5">{profile.job_title}</p>
                )}
                <div className="flex items-center gap-2 mt-1.5">
                  <RoleBadge role={profile.role} />
                  <span className="text-xs text-[#6B7272]">EduBridge Dubai</span>
                </div>
              </div>
            </div>
          </SheetHeader>

          <div className="pt-4 pb-1">
            <HomePunchCard compact />
          </div>

          <div className="space-y-2 pt-2">
            <Link
              href={isSuperAdmin ? '/admin/attendance' : '/attendance'}
              onClick={() => setAccountOpen(false)}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E4E7E7] hover:bg-[#F5F6F6] text-sm font-medium text-[#0A0A0A] transition"
            >
              <span className="flex items-center gap-3">
                <Clock className="w-5 h-5 text-[#00A57E]" />
                Attendance &amp; Leave
              </span>
              <ChevronRight className="w-4 h-4 text-[#6B7272]" />
            </Link>

            <Link
              href="/profile"
              onClick={() => setAccountOpen(false)}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E4E7E7] hover:bg-[#F5F6F6] text-sm font-medium text-[#0A0A0A] transition"
            >
              <span className="flex items-center gap-3">
                <User className="w-5 h-5 text-[#00A57E]" />
                My Profile & Preferences
              </span>
              <ChevronRight className="w-4 h-4 text-[#6B7272]" />
            </Link>

            <Link
              href="/payslips"
              onClick={() => setAccountOpen(false)}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E4E7E7] hover:bg-[#F5F6F6] text-sm font-medium text-[#0A0A0A] transition"
            >
              <span className="flex items-center gap-3">
                <Wallet className="w-5 h-5 text-[#00A57E]" />
                My Payslips
              </span>
              <ChevronRight className="w-4 h-4 text-[#6B7272]" />
            </Link>

            <Link
              href="/leaderboard"
              onClick={() => setAccountOpen(false)}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E4E7E7] hover:bg-[#F5F6F6] text-sm font-medium text-[#0A0A0A] transition"
            >
              <span className="flex items-center gap-3">
                <Trophy className="w-5 h-5 text-[#00A57E]" />
                Staff Leaderboard
              </span>
              <ChevronRight className="w-4 h-4 text-[#6B7272]" />
            </Link>

            <Link
              href="/notifications"
              onClick={() => setAccountOpen(false)}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E4E7E7] hover:bg-[#F5F6F6] text-sm font-medium text-[#0A0A0A] transition"
            >
              <span className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-[#00A57E]" />
                Notifications
              </span>
              <ChevronRight className="w-4 h-4 text-[#6B7272]" />
            </Link>

            {isAdminOrAbove && (
              <Link
                href="/admin"
                onClick={() => setAccountOpen(false)}
                className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E4E7E7] hover:bg-[#F5F6F6] text-sm font-medium text-[#0A0A0A] transition"
              >
                <span className="flex items-center gap-3">
                  <ShieldCheck className="w-5 h-5 text-[#00A57E]" />
                  Admin Console & Settings
                </span>
                <ChevronRight className="w-4 h-4 text-[#6B7272]" />
              </Link>
            )}

            <Link
              href="/reset-password"
              onClick={() => setAccountOpen(false)}
              className="flex items-center justify-between p-3.5 rounded-2xl border border-[#E4E7E7] hover:bg-[#F5F6F6] text-sm font-medium text-[#0A0A0A] transition"
            >
              <span className="flex items-center gap-3">
                <KeyRound className="w-5 h-5 text-[#00A57E]" />
                Change Password
              </span>
              <ChevronRight className="w-4 h-4 text-[#6B7272]" />
            </Link>

            <button
              type="button"
              onClick={() => {
                setAccountOpen(false)
                setLogoutDialogOpen(true)
              }}
              className="flex items-center justify-between w-full p-3.5 rounded-2xl border border-red-200 bg-red-50/50 hover:bg-red-50 text-sm font-medium text-red-600 transition"
            >
              <span className="flex items-center gap-3">
                <LogOut className="w-5 h-5 text-red-600" />
                Sign Out
              </span>
              <ChevronRight className="w-4 h-4 text-red-400" />
            </button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Logout Confirmation Dialog */}
      <Dialog open={logoutDialogOpen} onOpenChange={setLogoutDialogOpen}>
        <DialogContent className="max-w-sm rounded-2xl p-6 bg-white border border-[#E4E7E7]">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-[#0A0A0A]">
              Confirm Sign Out
            </DialogTitle>
            <DialogDescription className="text-xs text-[#6B7272] mt-1.5">
              Are you sure you want to end your session? Any unsaved edits will be lost.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex items-center justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setLogoutDialogOpen(false)}
              className="rounded-xl border-[#E4E7E7] text-xs h-9"
            >
              Cancel
            </Button>
            <form action="/api/auth/signout" method="POST">
              <Button
                type="submit"
                className="bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs h-9"
              >
                Sign Out
              </Button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
