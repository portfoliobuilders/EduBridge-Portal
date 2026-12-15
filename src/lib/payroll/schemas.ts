import { z } from 'zod'

/** "YYYY-MM" from <input type="month"> */
export const monthSchema = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Pick a month')

export const uuidSchema = z.string().uuid()

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid date')

/** Money typed by a person, kept as a string so it reaches Postgres numeric exactly. */
export const moneyString = z
  .string()
  .trim()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, 'Enter an amount like 12500 or 12500.50')

export const salaryFormSchema = z.object({
  userId: uuidSchema,
  baseSalary: moneyString,
  lastWorkingDay: z.union([isoDate, z.literal('')]),
  isPayrollEnabled: z.boolean(),
  notes: z.string().trim().max(500),
})
export type SalaryFormValues = z.infer<typeof salaryFormSchema>

export const commissionRuleFormSchema = z
  .object({
    userId: uuidSchema,
    name: z.string().trim().min(2, 'Name the rule').max(80),
    basis: z.enum(['collections', 'admissions']),
    mode: z.enum(['above_target', 'whole_once_target_hit']),
    target: z.string().trim(),
    ratePercent: z.string().trim(),
    amountPerSale: z.string().trim(),
    effectiveFrom: isoDate,
    effectiveTo: z.union([isoDate, z.literal('')]),
  })
  .superRefine((v, ctx) => {
    if (v.basis === 'collections') {
      if (!moneyString.safeParse(v.target || '0').success) {
        ctx.addIssue({ code: 'custom', path: ['target'], message: 'Enter a target in AED (0 for none)' })
      }
      const ok = /^\d{1,3}(\.\d{1,2})?$/.test(v.ratePercent)
      const n = ok ? Number(v.ratePercent) : NaN
      if (!ok || n <= 0 || n > 100) {
        ctx.addIssue({ code: 'custom', path: ['ratePercent'], message: 'Enter a percentage between 0.01 and 100' })
      }
    } else {
      if (!/^\d{1,6}$/.test(v.target || '0')) {
        ctx.addIssue({ code: 'custom', path: ['target'], message: 'Enter a whole number of sales (0 for none)' })
      }
      const ok = moneyString.safeParse(v.amountPerSale).success && Number(v.amountPerSale) > 0
      if (!ok) {
        ctx.addIssue({ code: 'custom', path: ['amountPerSale'], message: 'Enter AED per sale' })
      }
    }
    if (v.effectiveTo && v.effectiveTo < v.effectiveFrom) {
      ctx.addIssue({ code: 'custom', path: ['effectiveTo'], message: 'End date is before start date' })
    }
  })
export type CommissionRuleFormValues = z.infer<typeof commissionRuleFormSchema>

export const archiveRuleSchema = z.object({
  ruleId: uuidSchema,
  reason: z.string().trim().min(3, 'Give a reason').max(300),
})

export const overrideSchema = z
  .object({
    lineId: uuidSchema,
    override: z.boolean(),
    reason: z.string().trim().max(300),
  })
  .refine((v) => !v.override || v.reason.length >= 3, {
    path: ['reason'],
    message: 'Give a reason',
  })

export const latesRuleSchema = z.coerce.number().int().min(0).max(31)

/** "2025-03" → "2025-03-01" */
export function monthToDate(month: string): string {
  return `${month}-01`
}

/** Current month in Dubai as "YYYY-MM". */
export function currentDubaiMonth(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dubai',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now)
  const y = parts.find((p) => p.type === 'year')?.value
  const m = parts.find((p) => p.type === 'month')?.value
  return `${y}-${m}`
}

/** "2025-03-01" or "2025-03" → "March 2025" */
export function formatPayrollMonth(value: string): string {
  const [y, m] = value.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
