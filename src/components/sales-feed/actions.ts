'use server'

import { createClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/auth'

export type SalesFeedKind = 'admission' | 'repayment' | 'other'

export interface SalesFeedEvent {
  id: string
  kind: SalesFeedKind
  staffId: string
  staffName: string
  universityName: string | null
  courseName: string | null
  /** null when the owner has hidden AED amounts from staff */
  amount: number | null
  happenedAt: string
}

/**
 * Recent valid payments for the live team feed. The RPC never returns candidate
 * details and nulls amounts for staff unless company_settings.show_aed_to_staff is on.
 */
export async function getSalesFeedAction(
  limit = 20
): Promise<{ success: true; events: SalesFeedEvent[] } | { success: false; error: string }> {
  try {
    await requireUser()
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('get_sales_feed', { p_limit: limit })
    if (error) return { success: false, error: error.message }

    const events: SalesFeedEvent[] = (data ?? []).map((row) => ({
      id: row.id,
      kind: (['admission', 'repayment'].includes(row.kind) ? row.kind : 'other') as SalesFeedKind,
      staffId: row.staff_id,
      staffName: row.staff_name,
      universityName: row.university_name,
      courseName: row.course_name,
      amount: row.amount === null ? null : Number(row.amount),
      happenedAt: row.happened_at,
    }))
    return { success: true, events }
  } catch (err: unknown) {
    return { success: false, error: err instanceof Error ? err.message : 'Failed to load sales feed' }
  }
}
