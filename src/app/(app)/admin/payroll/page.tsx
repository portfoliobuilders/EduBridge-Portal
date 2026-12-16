import React from 'react'
import type { Metadata } from 'next'
import { requireAdminOrAbove } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/PageHeader'
import { Breadcrumbs } from '@/components/navigation/Breadcrumbs'
import type { PayrollLine, PayrollRun } from '@/lib/payroll/types'
import { currentDubaiMonth, monthSchema, monthToDate } from '@/lib/payroll/schemas'
import { PayrollClient, type PayrollTotals } from './PayrollClient'

export const metadata: Metadata = { title: 'Payroll' }
export const dynamic = 'force-dynamic'

export default async function PayrollPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>
}) {
  const { profile } = await requireAdminOrAbove()
  const isOwner = profile.role === 'super_admin' || profile.role === 'owner'

  const { month: monthParam } = await searchParams
  const month = monthSchema.safeParse(monthParam).success ? monthParam! : currentDubaiMonth()

  const supabase = await createClient()
  const db = supabase

  const [{ data: run }, { data: settings }] = await Promise.all([
    db.from('payroll_runs').select('*').eq('period_month', monthToDate(month)).maybeSingle(),
    db.from('company_settings').select('payroll_lates_per_half_day').eq('singleton', true).maybeSingle(),
  ])

  let lines: PayrollLine[] = []
  let totals: PayrollTotals | null = null
  const names: Record<string, string> = {}

  if (run) {
    const [{ data: lineRows }, { data: totalRows }] = await Promise.all([
      db
        .from('payroll_lines')
        .select('*')
        .eq('run_id', (run as PayrollRun).id)
        .eq('is_excluded', false),
      db.rpc('payroll_run_totals', { p_run_id: (run as PayrollRun).id }),
    ])
    lines = (lineRows ?? []) as unknown as PayrollLine[]
    totals = ((totalRows ?? []) as PayrollTotals[])[0] ?? null

    if (lines.length > 0) {
      const { data: people } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', lines.map((l) => l.user_id))
      for (const p of people ?? []) names[p.id] = p.full_name || 'Unnamed'
      lines.sort((a, b) => (names[a.user_id] ?? '').localeCompare(names[b.user_id] ?? ''))
    }
  }

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: 'Admin', href: '/admin' }, { label: 'Payroll' }]} />
      <PageHeader
        title="Payroll"
        subtitle="Monthly salary = base − attendance deduction + commission (+ adjustments for earlier months)"
      />
      <PayrollClient
        month={month}
        maxMonth={currentDubaiMonth()}
        run={(run as PayrollRun | null) ?? null}
        lines={lines}
        names={names}
        totals={totals}
        isOwner={isOwner}
        latesPerHalfDay={
          (settings as { payroll_lates_per_half_day?: number } | null)?.payroll_lates_per_half_day ?? 3
        }
      />
    </div>
  )
}
