export const ADMIN_TABS = [
  { href: '/admin', label: 'Overview' },
  { href: '/admin/attendance', label: 'Attendance' },
  { href: '/admin/payroll', label: 'Payroll' },
  { href: '/admin/programs', label: 'Programmes' },
  { href: '/admin/programs/import', label: 'Bulk Import' },
  { href: '/admin/staff', label: 'Staff' },
  { href: '/admin/settings', label: 'Settings' },
] as const

/**
 * The active tab is the one with the longest href that prefixes the path, so
 * /admin/programs/import → Bulk Import, /admin/programs/<uni>/<course> → Programmes,
 * /admin/staff/<id> → Staff, /admin → Overview.
 */
export function activeAdminTab(pathname: string): string | null {
  let best: string | null = null
  for (const { href } of ADMIN_TABS) {
    const matches = pathname === href || pathname.startsWith(`${href}/`)
    if (matches && (!best || href.length > best.length)) best = href
  }
  return best
}
