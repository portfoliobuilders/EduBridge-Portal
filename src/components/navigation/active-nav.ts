/**
 * Picks the ONE nav link that should be highlighted for a path: the longest href
 * that matches on a segment boundary. Without this, /admin/attendance lit up both
 * "Attendance" (/admin/attendance) and "Admin" (/admin) in the sidebar.
 */
export function activeNavHref(pathname: string, hrefs: readonly string[]): string | null {
  let best: string | null = null
  for (const href of hrefs) {
    const matches =
      href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
    if (matches && (!best || href.length > best.length)) best = href
  }
  return best
}
