'use client'

import React, { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { formatMoney } from '@/lib/money'
import { formatPayrollMonth } from '@/lib/payroll/schemas'
import type { PayrollLine, PayrollRun } from '@/lib/payroll/types'
import { PayslipBreakdown } from '@/components/payroll/PayslipBreakdown'
import { finalisePayrollAction, generatePayrollAction, setOverrideAction } from './actions'

export interface PayrollTotals {
  staff_count: number
  base_total: number
  deduction_total: number
  commission_total: number
  adjustments_total: number
  net_total: number
  blocked_count: number
}

export function PayrollClient(props: {
  month: string
  maxMonth: string
  run: PayrollRun | null
  lines: PayrollLine[]
  names: Record<string, string>
  totals: PayrollTotals | null
  isOwner: boolean
  latesPerHalfDay: number
}) {
  const { month, maxMonth, run, lines, names, totals, isOwner } = props
  const router = useRouter()
  const [pending, start] = useTransition()
  const [reason, setReason] = useState<Record<string, string>>({})
  const finalised = run?.status === 'finalised'

  const go = (fn: () => Promise<{ success: boolean; error?: string }>, ok: string) =>
    start(async () => {
      const res = await fn()
      if (res.success) {
        toast.success(ok)
        router.refresh()
      } else toast.error(res.error ?? 'Failed')
    })

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
        <label className="text-sm font-medium">
          Month
          <input
            type="month"
            value={month}
            max={maxMonth}
            onChange={(e) => e.target.value && router.push(`/admin/payroll?month=${e.target.value}`)}
            className="block mt-1 h-11 rounded-xl border border-[#E4E7E7] px-3 w-full"
          />
        </label>
        {!finalised && (
          <Button size="lg" disabled={pending} onClick={() => go(() => generatePayrollAction(month), 'Payroll calculated')}>
            {run ? 'Recalculate' : 'Calculate payroll'}
          </Button>
        )}
        {isOwner && run && !finalised && (
          <Button
            size="lg"
            variant="outline"
            disabled={pending || (totals?.blocked_count ?? 0) > 0}
            onClick={() => {
              if (confirm(`Finalise ${formatPayrollMonth(month)}? Payslips become final and visible to staff.`))
                go(() => finalisePayrollAction(run.id), 'Payroll finalised')
            }}
          >
            Finalise
          </Button>
        )}
      </div>

      <p className="text-sm text-[#6B7272]">
        {formatPayrollMonth(month)} · {run ? (finalised ? 'Finalised' : 'Draft') : 'Not calculated yet'} · every{' '}
        {props.latesPerHalfDay || '∞'} lates = half day
      </p>

      {totals && (
        <div className="bg-white rounded-2xl border border-[#E4E7E7] p-4 grid grid-cols-2 gap-2 text-sm tabular-nums">
          <span>Staff</span><span className="text-right">{totals.staff_count}</span>
          <span>Base</span><span className="text-right">{formatMoney(totals.base_total)}</span>
          <span>Deductions</span><span className="text-right">{formatMoney(totals.deduction_total)}</span>
          <span>Commission</span><span className="text-right">{formatMoney(totals.commission_total)}</span>
          <span>Adjustments</span><span className="text-right">{formatMoney(totals.adjustments_total)}</span>
          <span className="font-semibold">Net total</span>
          <span className="text-right font-semibold">{formatMoney(totals.net_total)}</span>
        </div>
      )}

      {lines.map((l) => {
        const blocked = l.unresolved_days > 0 && !l.override_unresolved
        return (
          <details key={l.id} className="bg-white rounded-2xl border border-[#E4E7E7] p-4">
            <summary className="flex justify-between gap-3 min-h-11 items-center cursor-pointer">
              <span className="font-medium">{props.names[l.user_id] ?? names[l.user_id]}</span>
              <span className="tabular-nums font-semibold">{formatMoney(l.net_pay)}</span>
            </summary>
            {blocked && (
              <div className="mt-3 rounded-xl bg-[#FFF8EB] p-3 text-sm text-[#B7791F] space-y-2">
                <p>Unresolved attendance: {l.unresolved_dates.join(', ')}</p>
                {isOwner && !finalised && (
                  <>
                    <input
                      placeholder="Reason to treat as paid"
                      className="h-11 w-full rounded-xl border px-3"
                      value={reason[l.id] ?? ''}
                      onChange={(e) => setReason({ ...reason, [l.id]: e.target.value })}
                    />
                    <Button
                      size="lg"
                      disabled={pending}
                      onClick={() =>
                        go(() => setOverrideAction({ lineId: l.id, override: true, reason: reason[l.id] ?? '' }), 'Override saved')
                      }
                    >
                      Treat gaps as paid
                    </Button>
                  </>
                )}
              </div>
            )}
            <div className="mt-3">
              <PayslipBreakdown line={l} />
            </div>
          </details>
        )
      })}
    </div>
  )
}
