import React from 'react'
import { requireAdminOrAbove } from '@/lib/auth'
import { AdminNav } from '@/components/admin/AdminNav'

/**
 * Shared shell for every /admin page: the tab bar is rendered here once so it
 * can never be forgotten on a sub-page (attendance, import, detail pages).
 *
 * The guard mirrors the minimum every admin page already enforces, so staff
 * never see the admin tabs above a 404. Pages keep their own (stricter) checks —
 * layouts don't re-run on client navigation, so they are not the security boundary.
 */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdminOrAbove()
  return (
    <>
      <AdminNav />
      {children}
    </>
  )
}
