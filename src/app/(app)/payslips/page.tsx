import React from 'react'
import type { Metadata } from 'next'
import { Wallet } from 'lucide-react'
import { requireUser } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/PageHeader'
import { PayslipBreakdown } from '@/components/payroll/PayslipBreakdown'
import { formatMoney } from '@/lib/money'
import { formatPayrollMonth } from '@/lib/payroll/schemas'
import type { PayrollLine } from '@/lib/payroll/types'

export const metadata: Metadata = { title: 'My payslips' }
export const dynamic = 'force-dynamic'

type PayslipRow = PayrollLine & {
  payroll_runs: { period_month: string; finalised_at: string | null; status: string } | null
}

export default async function PayslipsPage() {
  const { profile } = await requireUser()
  const supabase = await createClient()

  // RLS returns a person's own lines only once the month is finalised. Admins can
  // also see lines of staff they manage, so filter to the caller explicitly.
  const { data } = await supabase
    .from('payroll_lines')
    .select('*, payroll_runs!inner(period_month, finalised_at, status)')
    .eq('user_id', profile.id)
    .eq('is_excluded', false)
    .eq('payroll_runs.status', 'finalised')

  const payslips = ((data ?? []) as unknown as PayslipRow[])
    .filter((p) => p.payroll_runs)
    .sort((a, b) => b.payroll_runs!.period_month.localeCompare(a.payroll_runs!.period_month))

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <PageHeader title="My payslips" subtitle="Your finalised monthly pay, itemised" />

      {payslips.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E4E7E7] p-8 text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-[#E6F6F2] flex items-center justify-center mb-3">
            <Wallet className="h-6 w-6 text-[#00A57E]" aria-hidden />
          </div>
          <p className="text-sm font-medium text-[#0A0A0A]">No payslips yet</p>
          <p className="text-xs text-[#6B7272] mt-1">
            Payslips appear here once the owner finalises a month&apos;s payroll.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {payslips.map((p, i) => (
            <details
              key={p.id}
              open={i === 0}
              className="group bg-white rounded-2xl border border-[#E4E7E7] shadow-xs"
            >
              <summary className="flex items-center justify-between gap-3 min-h-[56px] px-4 sm:px-5 py-3 cursor-pointer list-none">
                <div>
                  <p className="text-sm font-semibold text-[#0A0A0A]">
                    {formatPayrollMonth(p.payroll_runs!.period_month)}
                  </p>
                  <p className="text-xs text-[#6B7272]">Net pay</p>
                </div>
                <p className="text-base font-semibold tabular-nums text-[#0A0A0A]">{formatMoney(p.net_pay)}</p>
              </summary>
              <div className="px-4 sm:px-5 pb-4 border-t border-[#E4E7E7]">
                <PayslipBreakdown line={p} />
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  )
}
