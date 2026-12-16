import { describe, it, expect } from 'vitest'
import { activeAdminTab } from './admin-tabs'

describe('activeAdminTab', () => {
  it.each([
    ['/admin', '/admin'],
    ['/admin/attendance', '/admin/attendance'],
    ['/admin/payroll', '/admin/payroll'],
    ['/admin/programs', '/admin/programs'],
    ['/admin/programs/import', '/admin/programs/import'],
    ['/admin/programs/abc-uni', '/admin/programs'],
    ['/admin/programs/abc-uni/xyz-course', '/admin/programs'],
    ['/admin/staff', '/admin/staff'],
    ['/admin/staff/123', '/admin/staff'],
    ['/admin/settings', '/admin/settings'],
    ['/admin/programs-archive', '/admin'],
    ['/candidates', null],
  ])('%s → %s', (path, tab) => {
    expect(activeAdminTab(path)).toBe(tab)
  })
})
