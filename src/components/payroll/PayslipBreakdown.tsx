import React from 'react'
import { formatMoney } from '@/lib/money'
import { formatPayrollMonth } from '@/lib/payroll/schemas'
import type { CommissionBreakdownItem, PayrollLine } from '@/lib/payroll/types'

function Row({
  label,
  hint,
  value,
  tone = 'default',
  strong = false,
}: {
  label: string
  hint?: string
  value: string
  tone?: 'default' | 'minus' | 'plus'
  strong?: boolean
}) {
  return (
    <div className="flex items-start justify-between gap-3 py-2">
      <div className="min-w-0">
        <p className={strong ? 'text-sm font-semibold text-[#0A0A0A]' : 'text-sm text-[#0A0A0A]'}>{label}</p>
        {hint && <p className="text-xs text-[#6B7272] mt-0.5">{hint}</p>}
      </div>
      <p
        className={[
          'text-sm tabular-nums whitespace-nowrap',
          strong ? 'font-semibold' : 'font-medium',
          tone === 'minus' ? 'text-[#B7791F]' : tone === 'plus' ? 'text-[#00805F]' : 'text-[#0A0A0A]',
        ].join(' ')}
      >
        {value}
      </p>
    </div>
  )
}

function days(n: number) {
  return `${n} day${Number(n) === 1 ? '' : 's'}`
}

function ruleLabel(r: CommissionBreakdownItem, showAed: boolean) {
  const target =
    r.basis === 'collections'
      ? Number(r.target) > 0
        ? ` · target ${formatMoney(r.target)}`
        : ''
      : Number(r.target) > 0
        ? ` · target ${r.target} sales`
        : ''
  const how =
    r.basis === 'collections'
      ? `${r.rate_percent}% ${r.mode === 'above_target' ? 'above target' : 'of all collections once target hit'}`
      : `${formatMoney(r.amount_per_sale)} per sale ${r.mode === 'above_target' ? 'above target' : 'once target hit'}`
  const metric =
    r.basis === 'collections'
      ? showAed
        ? `Collected ${formatMoney(r.metric)} (excl. VAT)`
        : null
      : `${r.metric} admission${Number(r.metric) === 1 ? '' : 's'}`
  return [how + target, metric].filter(Boolean).join(' · ')
}

/** Itemised payslip. `showCollections` hides the AED collections figure for staff when the company hides AED. */
export function PayslipBreakdown({
  line,
  showCollections = true,
}: {
  line: PayrollLine
  showCollections?: boolean
}) {
  const deductionParts = [
    Number(line.absent_days) > 0 ? `${days(line.absent_days)} absent` : null,
    line.half_days > 0 ? `${line.half_days} half day${line.half_days === 1 ? '' : 's'}` : null,
    Number(line.unpaid_leave_days) > 0 ? `${days(line.unpaid_leave_days)} unpaid leave` : null,
    line.not_employed_days > 0 ? `${days(line.not_employed_days)} not yet joined / after leaving` : null,
    Number(line.late_deduction_days) > 0
      ? `${line.late_days} lates → ${days(line.late_deduction_days)}`
      : line.late_days > 0
        ? `${line.late_days} late (no cut)`
        : null,
  ].filter(Boolean)

  return (
    <div className="divide-y divide-[#E4E7E7]">
      <Row label="Base salary" value={formatMoney(line.base_salary)} />
      <Row
        label="Attendance deduction"
        hint={
          `${line.deduction_days} of ${line.working_days} working days` +
          (deductionParts.length ? ` — ${deductionParts.join(', ')}` : '')
        }
        value={Number(line.attendance_deduction) > 0 ? `− ${formatMoney(line.attendance_deduction)}` : formatMoney(0)}
        tone={Number(line.attendance_deduction) > 0 ? 'minus' : 'default'}
      />
      {line.commission_breakdown.length === 0 ? (
        <Row label="Commission" hint="No commission rule this month" value={formatMoney(0)} />
      ) : (
        line.commission_breakdown.map((r) => (
          <Row
            key={r.id}
            label={`Commission · ${r.name}`}
            hint={ruleLabel(r, showCollections)}
            value={formatMoney(r.amount)}
            tone={Number(r.amount) > 0 ? 'plus' : 'default'}
          />
        ))
      )}
      {line.adjustments.map((a) => (
        <Row
          key={a.source_month}
          label={`Adjustment for ${formatPayrollMonth(a.source_month)}`}
          hint={[
            a.voided_receipts.length ? `Voided: ${a.voided_receipts.join(', ')}` : null,
            a.backdated_receipts.length ? `Back-dated: ${a.backdated_receipts.join(', ')}` : null,
            `Commission recalculated ${formatMoney(a.recomputed_commission)} vs paid ${formatMoney(a.paid_commission)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
          value={Number(a.amount) < 0 ? `− ${formatMoney(Math.abs(Number(a.amount)))}` : formatMoney(a.amount)}
          tone={Number(a.amount) < 0 ? 'minus' : 'plus'}
        />
      ))}
      <Row label="Net pay" value={formatMoney(line.net_pay)} strong />
    </div>
  )
}
