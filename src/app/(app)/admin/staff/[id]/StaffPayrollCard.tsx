'use client'

import React, { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Archive, Loader2, Plus, Wallet } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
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
import {
  commissionRuleFormSchema,
  salaryFormSchema,
  type CommissionRuleFormValues,
  type SalaryFormValues,
} from '@/lib/payroll/schemas'
import type { CommissionRule, SalarySettings } from '@/lib/payroll/types'
import {
  archiveCommissionRuleAction,
  createCommissionRuleAction,
  saveSalaryAction,
} from './payroll-actions'

const field = 'h-11 rounded-xl border-[#E4E7E7] text-sm focus-visible:ring-[#00A57E]'
const primaryBtn =
  'min-h-[44px] px-4 rounded-xl bg-[#00A57E] hover:bg-[#00805F] text-white text-sm font-medium inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed transition-colors'
const ghostBtn =
  'min-h-[44px] px-4 rounded-xl border border-[#E4E7E7] text-sm font-medium text-[#0A0A0A] hover:bg-[#F5F6F6] inline-flex items-center justify-center gap-2 cursor-pointer transition-colors'

function FieldError({ message }: { message?: string }) {
  return message ? <p className="text-xs text-[#C53030] mt-1">{message}</p> : null
}

function todayDubai(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date())
}

export function describeRule(r: Pick<CommissionRule, 'basis' | 'mode' | 'target' | 'rate_percent' | 'amount_per_sale'>) {
  if (r.basis === 'collections') {
    const target = Number(r.target) > 0 ? formatMoney(r.target) : null
    if (r.mode === 'above_target') {
      return target
        ? `${r.rate_percent}% of collections above ${target}`
        : `${r.rate_percent}% of all collections`
    }
    return `${r.rate_percent}% of all collections once ${target ?? 'any'} is reached`
  }
  const target = Number(r.target) > 0 ? `${r.target} admissions` : null
  if (r.mode === 'above_target') {
    return target
      ? `${formatMoney(r.amount_per_sale)} per admission beyond ${target}`
      : `${formatMoney(r.amount_per_sale)} per admission`
  }
  return `${formatMoney(r.amount_per_sale)} per admission once ${target ?? 'any'} is reached`
}

function formatDate(d: string | null) {
  if (!d) return null
  const [y, m, day] = d.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export function StaffPayrollCard({
  userId,
  salary,
  rules,
  canEditSalary,
}: {
  userId: string
  salary: SalarySettings | null
  rules: CommissionRule[]
  canEditSalary: boolean
}) {
  const [ruleOpen, setRuleOpen] = useState(false)
  const [archiving, setArchiving] = useState<CommissionRule | null>(null)
  const active = rules.filter((r) => r.is_active)
  const archived = rules.filter((r) => !r.is_active)

  return (
    <section className="bg-white rounded-2xl border border-[#E4E7E7] shadow-xs">
      <div className="p-5 sm:p-6 border-b border-[#E4E7E7] flex items-start gap-3">
        <div className="h-10 w-10 rounded-xl bg-[#E6F6F2] flex items-center justify-center shrink-0">
          <Wallet className="h-5 w-5 text-[#00A57E]" aria-hidden />
        </div>
        <div>
          <h2 className="text-sm font-bold text-[#0A0A0A]">Payroll</h2>
          <p className="text-xs text-[#6B7272] mt-0.5">
            Monthly pay = base salary − attendance deduction + commission. Changes apply from the next
            payroll calculation; finalised months never change.
          </p>
        </div>
      </div>

      <SalaryForm userId={userId} salary={salary} canEdit={canEditSalary} />

      <div className="p-5 sm:p-6 border-t border-[#E4E7E7] space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-[#0A0A0A]">Commission rules</h3>
          <button type="button" className={ghostBtn} onClick={() => setRuleOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden />
            Add rule
          </button>
        </div>

        {active.length === 0 ? (
          <p className="text-sm text-[#6B7272] rounded-xl bg-[#F5F6F6] p-4">
            No commission rule — this person earns base salary only.
          </p>
        ) : (
          <ul className="space-y-2">
            {active.map((r) => (
              <li key={r.id} className="rounded-xl border border-[#E4E7E7] p-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#0A0A0A]">{r.name}</p>
                  <p className="text-xs text-[#6B7272] mt-0.5 tabular-nums">{describeRule(r)}</p>
                  <p className="text-xs text-[#6B7272] mt-0.5">
                    From {formatDate(r.effective_from)}
                    {r.effective_to ? ` to ${formatDate(r.effective_to)}` : ' · no end date'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setArchiving(r)}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-[#6B7272] hover:text-[#0A0A0A] hover:bg-[#F5F6F6] inline-flex items-center justify-center cursor-pointer"
                  aria-label={`Archive rule ${r.name}`}
                >
                  <Archive className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {archived.length > 0 && (
          <details className="text-xs text-[#6B7272]">
            <summary className="cursor-pointer min-h-[44px] flex items-center">
              {archived.length} archived rule{archived.length === 1 ? '' : 's'}
            </summary>
            <ul className="space-y-1.5 mt-1">
              {archived.map((r) => (
                <li key={r.id} className="rounded-xl bg-[#F5F6F6] p-3">
                  <span className="font-medium text-[#0A0A0A]">{r.name}</span> — {describeRule(r)}
                  {r.archive_reason ? <span className="block mt-0.5">Archived: {r.archive_reason}</span> : null}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      <AddRuleDialog userId={userId} open={ruleOpen} onOpenChange={setRuleOpen} />
      <ArchiveRuleDialog userId={userId} rule={archiving} onClose={() => setArchiving(null)} />
    </section>
  )
}

function SalaryForm({
  userId,
  salary,
  canEdit,
}: {
  userId: string
  salary: SalarySettings | null
  canEdit: boolean
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const form = useForm<SalaryFormValues>({
    resolver: zodResolver(salaryFormSchema),
    defaultValues: {
      userId,
      baseSalary: salary ? Number(salary.base_salary).toFixed(2) : '',
      lastWorkingDay: salary?.last_working_day ?? '',
      isPayrollEnabled: salary?.is_payroll_enabled ?? true,
      notes: salary?.notes ?? '',
    },
  })
  const { register, handleSubmit, formState, setValue, control } = form
  const isPayrollEnabled = useWatch({ control, name: 'isPayrollEnabled' })

  if (!canEdit) {
    return (
      <div className="p-5 sm:p-6 grid grid-cols-2 gap-3 text-sm">
        <span className="text-[#6B7272]">Base salary</span>
        <span className="text-right font-medium tabular-nums">
          {salary ? formatMoney(salary.base_salary) : 'Not set'}
        </span>
        <span className="text-[#6B7272]">On payroll</span>
        <span className="text-right">{salary ? (salary.is_payroll_enabled ? 'Yes' : 'No') : '—'}</span>
        {salary?.last_working_day && (
          <>
            <span className="text-[#6B7272]">Last working day</span>
            <span className="text-right">{formatDate(salary.last_working_day)}</span>
          </>
        )}
        <p className="col-span-2 text-xs text-[#6B7272]">Only the owner can change salaries.</p>
      </div>
    )
  }

  const onSubmit = (values: SalaryFormValues) =>
    start(async () => {
      const res = await saveSalaryAction(values)
      if (res.success) {
        toast.success('Salary saved')
        router.refresh()
      } else toast.error(res.error)
    })

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="p-5 sm:p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="base-salary" className="text-xs font-medium">
            Monthly base salary (AED)
          </Label>
          <Input
            id="base-salary"
            inputMode="decimal"
            placeholder="e.g. 6000.00"
            className={`${field} mt-1.5 tabular-nums`}
            {...register('baseSalary')}
          />
          <FieldError message={formState.errors.baseSalary?.message} />
        </div>
        <div>
          <Label htmlFor="last-day" className="text-xs font-medium">
            Last working day <span className="text-[#6B7272] font-normal">(only if leaving)</span>
          </Label>
          <Input id="last-day" type="date" className={`${field} mt-1.5`} {...register('lastWorkingDay')} />
          <FieldError message={formState.errors.lastWorkingDay?.message} />
        </div>
      </div>
      <div>
        <Label htmlFor="salary-notes" className="text-xs font-medium">
          Notes <span className="text-[#6B7272] font-normal">(optional, owner only)</span>
        </Label>
        <Input id="salary-notes" className={`${field} mt-1.5`} {...register('notes')} />
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <label className="flex items-center gap-3 min-h-[44px] text-sm cursor-pointer">
          <Switch
            checked={isPayrollEnabled}
            onCheckedChange={(v: boolean) => setValue('isPayrollEnabled', v, { shouldDirty: true })}
          />
          Include in monthly payroll
        </label>
        <button type="submit" disabled={pending || !formState.isDirty} className={primaryBtn}>
          {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
          {salary ? 'Save salary' : 'Set salary'}
        </button>
      </div>
    </form>
  )
}

function AddRuleDialog({
  userId,
  open,
  onOpenChange,
}: {
  userId: string
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const defaults: CommissionRuleFormValues = {
    userId,
    name: '',
    basis: 'collections',
    mode: 'above_target',
    target: '',
    ratePercent: '',
    amountPerSale: '',
    effectiveFrom: todayDubai().slice(0, 8) + '01',
    effectiveTo: '',
  }
  const { register, handleSubmit, formState, control, reset } = useForm<CommissionRuleFormValues>({
    resolver: zodResolver(commissionRuleFormSchema),
    defaultValues: defaults,
  })
  const basis = useWatch({ control, name: 'basis' })
  const mode = useWatch({ control, name: 'mode' })

  const close = (v: boolean) => {
    onOpenChange(v)
    if (!v) reset(defaults)
  }

  const onSubmit = (values: CommissionRuleFormValues) =>
    start(async () => {
      const res = await createCommissionRuleAction(values)
      if (res.success) {
        toast.success('Commission rule added')
        close(false)
        router.refresh()
      } else toast.error(res.error)
    })

  const preview =
    basis === 'collections'
      ? mode === 'above_target'
        ? 'Pays the percentage on collections (excluding VAT) above the target only.'
        : 'Once collections reach the target, pays the percentage on all collections that month.'
      : mode === 'above_target'
        ? 'Pays the amount for each admission beyond the target.'
        : 'Once admissions reach the target, pays the amount for every admission that month.'

  const segment = (selected: boolean) =>
    `flex-1 min-h-[44px] rounded-lg text-sm font-medium cursor-pointer transition-colors flex items-center justify-center px-2 text-center ${
      selected ? 'bg-white text-[#0A0A0A] shadow-xs' : 'text-[#6B7272] hover:text-[#0A0A0A]'
    }`

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <DialogHeader className="pr-14">
          <DialogTitle>Add commission rule</DialogTitle>
          <DialogDescription>Paid on top of base salary each month the rule is in effect.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col min-h-0 flex-1">
          <DialogBody>
            <div>
              <Label htmlFor="rule-name" className="text-xs font-medium">Rule name</Label>
              <Input id="rule-name" placeholder="e.g. Sales commission 2027" className={`${field} mt-1.5`} {...register('name')} />
              <FieldError message={formState.errors.name?.message} />
            </div>

            <fieldset>
              <legend className="text-xs font-medium mb-1.5">Based on</legend>
              <div className="flex gap-1 rounded-xl bg-[#F5F6F6] p-1">
                <label className={segment(basis === 'collections')}>
                  <input type="radio" value="collections" className="sr-only" {...register('basis')} />
                  Collections (AED)
                </label>
                <label className={segment(basis === 'admissions')}>
                  <input type="radio" value="admissions" className="sr-only" {...register('basis')} />
                  Number of admissions
                </label>
              </div>
            </fieldset>

            <fieldset>
              <legend className="text-xs font-medium mb-1.5">How it pays</legend>
              <div className="flex gap-1 rounded-xl bg-[#F5F6F6] p-1">
                <label className={segment(mode === 'above_target')}>
                  <input type="radio" value="above_target" className="sr-only" {...register('mode')} />
                  Only above target
                </label>
                <label className={segment(mode === 'whole_once_target_hit')}>
                  <input type="radio" value="whole_once_target_hit" className="sr-only" {...register('mode')} />
                  All, once target hit
                </label>
              </div>
              <p className="text-xs text-[#6B7272] mt-1.5">{preview}</p>
            </fieldset>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="rule-target" className="text-xs font-medium">
                  {basis === 'collections' ? 'Monthly target (AED)' : 'Monthly target (admissions)'}
                </Label>
                <Input
                  id="rule-target"
                  inputMode={basis === 'collections' ? 'decimal' : 'numeric'}
                  placeholder="0 = no target"
                  className={`${field} mt-1.5 tabular-nums`}
                  {...register('target')}
                />
                <FieldError message={formState.errors.target?.message} />
              </div>
              {basis === 'collections' ? (
                <div>
                  <Label htmlFor="rule-rate" className="text-xs font-medium">Commission %</Label>
                  <Input id="rule-rate" inputMode="decimal" placeholder="e.g. 5" className={`${field} mt-1.5 tabular-nums`} {...register('ratePercent')} />
                  <FieldError message={formState.errors.ratePercent?.message} />
                </div>
              ) : (
                <div>
                  <Label htmlFor="rule-per-sale" className="text-xs font-medium">AED per admission</Label>
                  <Input id="rule-per-sale" inputMode="decimal" placeholder="e.g. 250" className={`${field} mt-1.5 tabular-nums`} {...register('amountPerSale')} />
                  <FieldError message={formState.errors.amountPerSale?.message} />
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="rule-from" className="text-xs font-medium">Starts</Label>
                <Input id="rule-from" type="date" className={`${field} mt-1.5`} {...register('effectiveFrom')} />
                <FieldError message={formState.errors.effectiveFrom?.message} />
              </div>
              <div>
                <Label htmlFor="rule-to" className="text-xs font-medium">
                  Ends <span className="text-[#6B7272] font-normal">(optional)</span>
                </Label>
                <Input id="rule-to" type="date" className={`${field} mt-1.5`} {...register('effectiveTo')} />
                <FieldError message={formState.errors.effectiveTo?.message} />
              </div>
            </div>
          </DialogBody>
          <DialogFooter className="max-sm:flex-col-reverse max-sm:items-stretch">
            <button type="button" className={ghostBtn} onClick={() => close(false)}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryBtn}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Add rule
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function ArchiveRuleDialog({
  userId,
  rule,
  onClose,
}: {
  userId: string
  rule: CommissionRule | null
  onClose: () => void
}) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [reason, setReason] = useState('')

  const close = () => {
    setReason('')
    onClose()
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!rule) return
    start(async () => {
      const res = await archiveCommissionRuleAction({ ruleId: rule.id, reason, userId })
      if (res.success) {
        toast.success('Rule archived')
        close()
        router.refresh()
      } else toast.error(res.error)
    })
  }

  return (
    <Dialog open={rule !== null} onOpenChange={(v) => !v && close()}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader className="pr-14">
          <DialogTitle>Archive “{rule?.name}”?</DialogTitle>
          <DialogDescription>
            It stops applying from the next payroll calculation. Finalised months keep the commission
            already paid. Archived rules can’t be restored — add a new rule instead.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col">
          <DialogBody>
            <Label htmlFor="archive-reason" className="text-xs font-medium">Reason</Label>
            <Input
              id="archive-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Replaced by 2027 plan"
              className={`${field} -mt-2`}
              autoFocus
            />
          </DialogBody>
          <DialogFooter className="max-sm:flex-col-reverse max-sm:items-stretch">
            <button type="button" className={ghostBtn} onClick={close}>
              Cancel
            </button>
            <button type="submit" disabled={pending || reason.trim().length < 3} className={primaryBtn}>
              {pending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
              Archive rule
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
