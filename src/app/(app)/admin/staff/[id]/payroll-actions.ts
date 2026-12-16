'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth'
import {
  archiveRuleSchema,
  commissionRuleFormSchema,
  salaryFormSchema,
  type CommissionRuleFormValues,
  type SalaryFormValues,
} from '@/lib/payroll/schemas'

type ActionResult = { success: true } | { success: false; error: string }

/**
 * Roles mirror the SQL guards in 0071_payroll.sql:
 * - salaries: public.is_super_admin() → roles 'super_admin' and 'owner'
 * - commission rules: public.payroll_can_manage() → super_admin/owner, or an
 *   admin for staff in their scope (never themselves). The RPC re-checks scope.
 */
async function callerRole(): Promise<string | null> {
  const { user, profile } = await getUserProfile()
  if (!user || !profile || !profile.is_active) return null
  return profile.role
}

function fail(message: string | undefined): ActionResult {
  return { success: false, error: message || 'Something went wrong. Please try again.' }
}

export async function saveSalaryAction(input: SalaryFormValues): Promise<ActionResult> {
  const role = await callerRole()
  if (role !== 'super_admin' && role !== 'owner') return fail('Only the owner can set salaries')
  const parsed = salaryFormSchema.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message)
  const v = parsed.data

  const supabase = await createClient()
  const { error } = await supabase.rpc('payroll_upsert_salary', {
    p_user: v.userId,
    // numeric(12,2): send the validated decimal string unchanged (no JS float maths).
    p_base_salary: v.baseSalary as unknown as number,
    p_last_working_day: v.lastWorkingDay || undefined,
    p_is_payroll_enabled: v.isPayrollEnabled,
    p_notes: v.notes,
  })
  if (error) return fail(error.message)
  revalidatePath(`/admin/staff/${v.userId}`)
  return { success: true }
}

export async function createCommissionRuleAction(input: CommissionRuleFormValues): Promise<ActionResult> {
  const role = await callerRole()
  if (!role || !['super_admin', 'owner', 'admin'].includes(role)) return fail('Not allowed')
  const parsed = commissionRuleFormSchema.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message)
  const v = parsed.data
  const isCollections = v.basis === 'collections'

  const supabase = await createClient()
  const { error } = await supabase.rpc('payroll_create_commission_rule', {
    p_user: v.userId,
    p_name: v.name,
    p_basis: v.basis,
    p_mode: v.mode,
    p_target: (v.target || '0') as unknown as number,
    p_rate_percent: (isCollections ? v.ratePercent : null) as unknown as number,
    p_amount_per_sale: (isCollections ? null : v.amountPerSale) as unknown as number,
    p_effective_from: v.effectiveFrom,
    p_effective_to: v.effectiveTo || undefined,
  })
  if (error) return fail(error.message)
  revalidatePath(`/admin/staff/${v.userId}`)
  return { success: true }
}

export async function archiveCommissionRuleAction(input: {
  ruleId: string
  reason: string
  userId: string
}): Promise<ActionResult> {
  const role = await callerRole()
  if (!role || !['super_admin', 'owner', 'admin'].includes(role)) return fail('Not allowed')
  const parsed = archiveRuleSchema.safeParse(input)
  if (!parsed.success) return fail(parsed.error.issues[0]?.message)

  const supabase = await createClient()
  const { error } = await supabase.rpc('payroll_archive_commission_rule', {
    p_rule_id: parsed.data.ruleId,
    p_reason: parsed.data.reason,
  })
  if (error) return fail(error.message)
  revalidatePath(`/admin/staff/${input.userId}`)
  return { success: true }
}
