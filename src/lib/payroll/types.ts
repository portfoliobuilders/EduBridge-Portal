import type { SupabaseClient } from '@supabase/supabase-js'

/**
 * Row shapes for the payroll tables added in migration 0071_payroll.sql.
 * TODO: drop these and `payrollDb` once `supabase gen types` has been re-run
 * after the migration is pushed (src/types/database.ts does not know them yet).
 * Money columns are numeric(12,2); PostgREST returns them as JSON numbers and
 * they are only ever formatted for display here — never used for arithmetic.
 */
export type CommissionBasis = 'collections' | 'admissions'
export type CommissionMode = 'above_target' | 'whole_once_target_hit'

export interface CommissionRule {
  id: string
  user_id: string
  name: string
  basis: CommissionBasis
  mode: CommissionMode
  target: number
  rate_percent: number | null
  amount_per_sale: number | null
  effective_from: string
  effective_to: string | null
  is_active: boolean
  archive_reason: string | null
  archived_at: string | null
  created_at: string
}

export interface SalarySettings {
  user_id: string
  base_salary: number
  last_working_day: string | null
  is_payroll_enabled: boolean
  notes: string | null
  updated_at: string
}

export interface PayrollRun {
  id: string
  period_month: string
  status: 'draft' | 'finalised'
  created_at: string
  updated_at: string
  finalised_at: string | null
  finalised_by: string | null
}

export interface CommissionBreakdownItem {
  id: string
  name: string
  basis: CommissionBasis
  mode: CommissionMode
  target: number
  rate_percent: number | null
  amount_per_sale: number | null
  metric: number
  amount: number
}

export interface PayrollAdjustment {
  source_month: string
  amount: number
  paid_commission: number
  recomputed_commission: number
  prior_adjustments: number
  voided_receipts: string[]
  backdated_receipts: string[]
}

export interface PayrollLine {
  id: string
  run_id: string
  user_id: string
  is_excluded: boolean
  base_salary: number
  working_days: number
  deduction_days: number
  absent_days: number
  half_days: number
  unpaid_leave_days: number
  not_employed_days: number
  late_days: number
  late_deduction_days: number
  unresolved_days: number
  unresolved_dates: string[]
  attendance_deduction: number
  collections_net: number
  admissions_count: number
  commission: number
  commission_breakdown: CommissionBreakdownItem[]
  adjustments: PayrollAdjustment[]
  adjustments_total: number
  net_pay: number
  override_unresolved: boolean
  override_reason: string | null
  computed_at: string
}

/** Untyped view of the client for the payroll tables/RPCs (see TODO above). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function payrollDb(client: SupabaseClient<any, any, any>): SupabaseClient {
  return client as unknown as SupabaseClient
}
