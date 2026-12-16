'use client'

import React, { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { AlertTriangle, Calculator, CheckCircle2, ChevronDown, Loader2, Lock, Settings2 } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatMoney } from '@/lib/money'
import { formatPayrollMonth } from '@/lib/payroll/schemas'
import type { PayrollLine, PayrollRun } from '@/lib/payroll/types'
import { PayslipBreakdown } from '@/components/payroll/PayslipBreakdown'
import {
  finalisePayrollAction,
  generatePayrollAction,
  setLatesRuleAction,
  setOverrideAction,
} from './actions'

export interface PayrollTotals {
  staff_count: number
  base_total: number
  deduction_total: number
  commission_total: number
  adjustments_total: number
  net_total: number
  blocked_count: number
}

function formatGapDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  })
}

const primaryBtn =
  'min-h-[44px] px-4 rounded-xl bg-[#00A57E] hover:bg-[#00805F] text-white text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed transition-colors'
const ghostBtn =
  'min-h-[44px] px-4 rounded-xl border border-[#E4E7E7] bg-white text-sm font-medium text-[#0A0A0A] hover:bg-[#F5F6F6] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors'

type Result = { success: boolean; error?: string }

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
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [latesOpen, setLatesOpen] = useState(false)
  const finalised = run?.status === 'finalised'
  const blocked = totals?.blocked_count ?? 0

  const go = (fn: () => Promise<Result>, ok: string, after?: () => void) =>
    start(async () => {
      const res = await fn()
      if (res.success) {
        toast.success(ok)
        after?.()
        router.refresh()
      } else toast.error(res.error ?? 'Something went wrong')
    })

  return (
    <div className="space-y-5">
      {/* Controls + Status */}
      <div className="bg-white rounded-2xl border border-[#E4E7E7] p-4 sm:p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row gap-3 sm:items-end">
          <div className="sm:w-56">
            <Label htmlFor="payroll-month" className="text-xs font-semibold text-[#0A0A0A]">
              Payroll Month
            </Label>
            <Input
              id="payroll-month"
              type="month"
              value={month}
              max={maxMonth}
              onChange={(e) => e.target.value && router.push(`/admin/payroll?month=${e.target.value}`)}
              className="h-11 rounded-xl border-[#E4E7E7] mt-1.5"
            />
          </div>
          <div className="flex flex-wrap sm:flex-nowrap gap-2 sm:ml-auto">
            {!finalised && (
              <button
                type="button"
                className={primaryBtn}
                disabled={pending}
                onClick={() => go(() => generatePayrollAction(month), run ? 'Payroll recalculated' : 'Payroll calculated')}
              >
                {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Calculator className="h-4 w-4" aria-hidden />}
                {run ? 'Recalculate' : 'Calculate payroll'}
              </button>
            )}
            {isOwner && run && !finalised && (
              <button
                type="button"
                className={ghostBtn}
                disabled={pending || blocked > 0 || lines.length === 0}
                onClick={() => setConfirmOpen(true)}
                title={blocked > 0 ? 'Resolve attendance gaps first' : undefined}
              >
                <Lock className="h-4 w-4" aria-hidden />
                Finalise
              </button>
            )}
          </div>
        </div>

        {/* Integrated Status Bar */}
        <div className="mt-4 pt-3 border-t border-[#F0F2F2] flex flex-wrap items-center gap-2 text-xs sm:text-sm">
          <span
            className={[
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold',
              finalised
                ? 'bg-[#E6F6F2] text-[#00805F]'
                : run
                  ? 'bg-[#FFF8EB] text-[#B7791F]'
                  : 'bg-[#F5F6F6] text-[#6B7272]',
            ].join(' ')}
          >
            {finalised && <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />}
            {finalised ? 'Finalised' : run ? 'Draft' : 'Not calculated yet'}
          </span>
          <span className="font-medium text-[#0A0A0A]">{formatPayrollMonth(month)}</span>
          <span className="text-[#E4E7E7]">•</span>
          <span className="text-[#6B7272]">
            {props.latesPerHalfDay > 0
              ? `Every ${props.latesPerHalfDay} late arrivals = half-day cut`
              : 'Late arrivals are not deducted'}
          </span>
          {isOwner && (
            <button
              type="button"
              onClick={() => setLatesOpen(true)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#00A57E] hover:text-[#00805F] px-2 py-1 rounded-lg hover:bg-[#E6F6F2]/60 transition-colors cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5" aria-hidden />
              Change rule
            </button>
          )}
        </div>
      </div>

      {blocked > 0 && !finalised && (
        <div className="rounded-2xl bg-[#FFF8EB] border border-[#F3DDB0] p-4 flex gap-3 text-sm text-[#7A5212]">
          <AlertTriangle className="h-5 w-5 text-[#B7791F] shrink-0" aria-hidden />
          <p>
            {blocked} {blocked === 1 ? 'person has' : 'people have'} working days with no attendance record.
            Fix their attendance and recalculate{isOwner ? ', or treat the gaps as paid below' : ''} before
            finalising.
          </p>
        </div>
      )}

      {/* Totals */}
      {totals && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <Stat label="People" value={String(totals.staff_count)} />
          <Stat label="Base salaries" value={formatMoney(totals.base_total)} />
          <Stat label="Attendance cuts" value={`− ${formatMoney(totals.deduction_total)}`} tone="minus" />
          <Stat
            label="Commission + adj."
            value={formatMoney(Number(totals.commission_total) + Number(totals.adjustments_total))}
            tone="plus"
          />
          <Stat label="Total to pay" value={formatMoney(totals.net_total)} strong className="col-span-2 lg:col-span-1" />
        </div>
      )}

      {/* Lines */}
      {run && lines.length === 0 && (
        <div className="bg-white rounded-2xl border border-[#E4E7E7] p-6 text-sm text-[#6B7272]">
          Nobody is on payroll for this month. Set a base salary on each person&apos;s page under{' '}
          <Link href="/admin/staff" className="text-[#00A57E] font-medium hover:underline">
            Staff
          </Link>
          , then recalculate.
        </div>
      )}
      {!run && (
        <div className="bg-white rounded-2xl border border-[#E4E7E7] p-6 text-sm text-[#6B7272]">
          Press <span className="font-medium text-[#0A0A0A]">Calculate payroll</span> to build a draft for{' '}
          {formatPayrollMonth(month)}. Drafts can be recalculated any time until the owner finalises.
        </div>
      )}

      <div className="space-y-3">
        {lines.map((l) => {
          const gaps = l.unresolved_days > 0 && !l.override_unresolved
          return (
            <details key={l.id} className="group bg-white rounded-2xl border border-[#E4E7E7] shadow-xs">
              <summary className="flex items-center justify-between gap-3 min-h-[64px] px-4 sm:px-5 py-3.5 cursor-pointer list-none hover:bg-[#FAFAFA] rounded-2xl transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#E6F6F2] text-[#00805F] font-bold text-xs flex items-center justify-center shrink-0">
                    {(names[l.user_id]?.trim()?.[0] || 'U').toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#0A0A0A] truncate">{names[l.user_id] ?? 'Unnamed'}</p>
                    <p className="text-xs text-[#6B7272] tabular-nums">
                      {Number(l.deduction_days) > 0 ? `${l.deduction_days} day cut` : 'Full attendance'}
                      {Number(l.commission) > 0 ? ` · ${formatMoney(l.commission)} commission` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  {gaps && (
                    <span className="rounded-full bg-[#FFF8EB] border border-[#F3DDB0] text-[#B7791F] text-[11px] font-semibold px-2.5 py-0.5">
                      {l.unresolved_days} {l.unresolved_days === 1 ? 'gap' : 'gaps'}
                    </span>
                  )}
                  <span className="text-sm font-semibold tabular-nums text-[#0A0A0A]">{formatMoney(l.net_pay)}</span>
                  <ChevronDown className="h-4 w-4 text-[#6B7272] transition-transform group-open:rotate-180" aria-hidden />
                </div>
              </summary>

              <div className="px-4 sm:px-5 pb-4 border-t border-[#E4E7E7] space-y-3">
                {gaps && (
                  <div className="mt-3 rounded-xl bg-[#FFF8EB] border border-[#F3DDB0] p-3.5 text-sm text-[#7A5212] space-y-3">
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#9C6514]">
                        No attendance recorded ({l.unresolved_dates.length} {l.unresolved_dates.length === 1 ? 'day' : 'days'})
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {l.unresolved_dates.map((d) => (
                          <span
                            key={d}
                            className="inline-flex items-center px-2 py-0.5 rounded-md bg-white/80 border border-[#F3DDB0] text-[11px] font-medium text-[#7A5212] tabular-nums"
                          >
                            {formatGapDate(d)}
                          </span>
                        ))}
                      </div>
                    </div>
                    {isOwner && !finalised && (
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Input
                          placeholder="Reason to treat these days as paid (min 3 chars)"
                          className="h-11 rounded-xl border-[#E4E7E7] bg-white flex-1"
                          value={reason[l.id] ?? ''}
                          onChange={(e) => setReason({ ...reason, [l.id]: e.target.value })}
                        />
                        <button
                          type="button"
                          className={primaryBtn}
                          disabled={pending || (reason[l.id] ?? '').trim().length < 3}
                          onClick={() =>
                            go(
                              () => setOverrideAction({ lineId: l.id, override: true, reason: reason[l.id] ?? '' }),
                              'Gaps treated as paid'
                            )
                          }
                        >
                          Treat as paid
                        </button>
                      </div>
                    )}
                  </div>
                )}
                {l.override_unresolved && l.override_reason && (
                  <p className="mt-3 text-xs text-[#6B7272]">Gaps treated as paid: {l.override_reason}</p>
                )}
                <PayslipBreakdown line={l} />
                <Link
                  href={`/admin/staff/${l.user_id}`}
                  className="inline-flex items-center min-h-[44px] text-xs font-medium text-[#00A57E] hover:text-[#00805F]"
                >
                  Salary &amp; commission rules →
                </Link>
              </div>
            </details>
          )
        })}
      </div>

      {/* Finalise confirmation */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader className="pr-14">
            <DialogTitle>Finalise {formatPayrollMonth(month)}?</DialogTitle>
            <DialogDescription>
              Payslips become final and visible to each person. This can’t be undone — later receipt voids or
              back-dated receipts are settled as adjustments in a future month.
            </DialogDescription>
          </DialogHeader>
          {totals && (
            <DialogBody className="grid grid-cols-2 gap-2 text-sm tabular-nums space-y-0">
              <span className="text-[#6B7272]">People</span>
              <span className="text-right">{totals.staff_count}</span>
              <span className="font-semibold">Total to pay</span>
              <span className="text-right font-semibold">{formatMoney(totals.net_total)}</span>
            </DialogBody>
          )}
          <DialogFooter className="max-sm:flex-col-reverse max-sm:items-stretch">
            <button type="button" className={ghostBtn} onClick={() => setConfirmOpen(false)}>
              Cancel
            </button>
            <button
              type="button"
              className={primaryBtn}
              disabled={pending || !run}
              onClick={() => run && go(() => finalisePayrollAction(run.id), 'Payroll finalised', () => setConfirmOpen(false))}
            >
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Finalise payroll
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {isOwner && (
        <LatesDialog
          open={latesOpen}
          onOpenChange={setLatesOpen}
          current={props.latesPerHalfDay}
          pending={pending}
          onSave={(n) => go(() => setLatesRuleAction(n), 'Late-arrival rule saved', () => setLatesOpen(false))}
        />
      )}
    </div>
  )
}

function Stat({
  label,
  value,
  tone = 'default',
  strong = false,
  className = '',
}: {
  label: string
  value: string
  tone?: 'default' | 'minus' | 'plus'
  strong?: boolean
  className?: string
}) {
  return (
    <div
      className={[
        'rounded-2xl border p-4',
        strong ? 'bg-[#00A57E] border-[#00A57E] text-white' : 'bg-white border-[#E4E7E7]',
        className,
      ].join(' ')}
    >
      <p className={strong ? 'text-xs text-white/80' : 'text-xs text-[#6B7272]'}>{label}</p>
      <p
        className={[
          'mt-1 text-base sm:text-lg font-semibold tabular-nums font-display',
          strong ? '' : tone === 'minus' ? 'text-[#B7791F]' : tone === 'plus' ? 'text-[#00805F]' : 'text-[#0A0A0A]',
        ].join(' ')}
      >
        {value}
      </p>
    </div>
  )
}

function LatesDialog({
  open,
  onOpenChange,
  current,
  pending,
  onSave,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  current: number
  pending: boolean
  onSave: (n: number) => void
}) {
  const [value, setValue] = useState(String(current))
  const n = Number(value)
  const valid = /^\d{1,2}$/.test(value) && n >= 0 && n <= 31

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v)
        if (v) setValue(String(current))
      }}
    >
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader className="pr-14">
          <DialogTitle>Late-arrival deduction</DialogTitle>
          <DialogDescription>
            Arriving after the grace time (10:15) counts as late. Each set of this many lates in a month cuts half
            a day’s pay. Use 0 to never deduct for lateness.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (valid) onSave(n)
          }}
        >
          <DialogBody>
            <Label htmlFor="lates-per-half-day" className="text-xs font-medium">
              Lates per half-day cut
            </Label>
            <Input
              id="lates-per-half-day"
              inputMode="numeric"
              value={value}
              onChange={(e) => setValue(e.target.value.trim())}
              className="h-11 rounded-xl border-[#E4E7E7] -mt-2 tabular-nums"
              autoFocus
            />
            {!valid && <p className="text-xs text-[#C53030] -mt-2">Enter a whole number from 0 to 31</p>}
            <p className="text-xs text-[#6B7272] -mt-2">
              Applies the next time a draft is calculated. Finalised months don’t change.
            </p>
          </DialogBody>
          <DialogFooter className="max-sm:flex-col-reverse max-sm:items-stretch">
            <button type="button" className={ghostBtn} onClick={() => onOpenChange(false)}>
              Cancel
            </button>
            <button type="submit" className={primaryBtn} disabled={!valid || pending}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Save
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
