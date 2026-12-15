'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getUserProfile } from '@/lib/auth'
import { payrollDb } from '@/lib/payroll/types'
import {
  latesRuleSchema,
  monthSchema,
  monthToDate,
  overrideSchema,
  uuidSchema,
} from '@/lib/payroll/schemas'

type ActionResult = { success: true } | { success: false; error: string }

const ADMIN_ROLES = ['super_admin', 'owner', 'admin']
const OWNER_ROLES = ['super_admin', 'owner']

async function caller(roles: string[]) {
  const { user, profile } = await getUserProfile()
  if (!user || !profile || !profile.is_active || !roles.includes(profile.role)) {
    return null
  }
  return profile
}

function rpcError(message: string | undefined): ActionResult {
  // RPCs raise plain-English exceptions; anything else is shown generically.
  return { success: false, error: message || 'Something went wrong. Please try again.' }
}

export async function generatePayrollAction(month: string): Promise<ActionResult> {
  if (!(await caller(ADMIN_ROLES))) return { success: false, error: 'Not allowed' }
  const parsed = monthSchema.safeParse(month)
  if (!parsed.success) return { success: false, error: 'Pick a valid month' }

  const db = payrollDb(await createClient())
  const { error } = await db.rpc('generate_payroll_run', { p_month: monthToDate(parsed.data) })
  if (error) return rpcError(error.message)
  revalidatePath('/admin/payroll')
  return { success: true }
}

export async function finalisePayrollAction(runId: string): Promise<ActionResult> {
  if (!(await caller(OWNER_ROLES))) return { success: false, error: 'Only the owner can finalise payroll' }
  const parsed = uuidSchema.safeParse(runId)
  if (!parsed.success) return { success: false, error: 'Invalid run' }

  const db = payrollDb(await createClient())
  const { error } = await db.rpc('finalise_payroll_run', { p_run_id: parsed.data })
  if (error) return rpcError(error.message)
  revalidatePath('/admin/payroll')
  revalidatePath('/payslips')
  return { success: true }
}

export async function setOverrideAction(input: {
  lineId: string
  override: boolean
  reason: string
}): Promise<ActionResult> {
  if (!(await caller(OWNER_ROLES))) return { success: false, error: 'Only the owner can override' }
  const parsed = overrideSchema.safeParse(input)
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid input' }

  const db = payrollDb(await createClient())
  const { error } = await db.rpc('payroll_set_override', {
    p_line_id: parsed.data.lineId,
    p_override: parsed.data.override,
    p_reason: parsed.data.reason,
  })
  if (error) return rpcError(error.message)
  revalidatePath('/admin/payroll')
  return { success: true }
}

export async function setLatesRuleAction(value: number): Promise<ActionResult> {
  if (!(await caller(OWNER_ROLES))) return { success: false, error: 'Only the owner can change this' }
  const parsed = latesRuleSchema.safeParse(value)
  if (!parsed.success) return { success: false, error: 'Enter a whole number from 0 to 31' }

  const db = payrollDb(await createClient())
  const { error } = await db.rpc('payroll_set_lates_rule', { p_lates_per_half_day: parsed.data })
  if (error) return rpcError(error.message)
  revalidatePath('/admin/payroll')
  return { success: true }
}
