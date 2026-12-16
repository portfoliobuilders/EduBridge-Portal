import { describe, it, expect } from 'vitest'
import { activeNavHref } from './active-nav'

const superAdminNav = ['/', '/candidates', '/admin/attendance', '/leaderboard', '/reports', '/payslips', '/admin']
const staffNav = ['/', '/candidates', '/attendance', '/leaderboard', '/reports', '/payslips']

describe('activeNavHref', () => {
  it.each([
    ['/', '/'],
    ['/candidates/abc', '/candidates'],
    ['/admin/attendance', '/admin/attendance'],
    ['/admin', '/admin'],
    ['/admin/staff/1', '/admin'],
    ['/admin/payroll', '/admin'],
    ['/receipts/new', null],
    ['/candidates-archive', null],
  ])('super admin %s → %s', (path, href) => {
    expect(activeNavHref(path, superAdminNav)).toBe(href)
  })

  it('staff attendance', () => {
    expect(activeNavHref('/attendance', staffNav)).toBe('/attendance')
    expect(activeNavHref('/', staffNav)).toBe('/')
  })
})
