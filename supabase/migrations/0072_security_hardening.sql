-- =============================================================================
-- Migration: 0072_security_hardening.sql
-- Fixes from the Supabase Security/Performance Advisor run on 2026-12-16.
--
-- 1. delete_test_candidate(uuid) hard-deletes a candidate INCLUDING payments,
--    documents and audit rows (and disables the no-delete trigger). It was
--    executable by every signed-in user. Only e2e tests call it, with the
--    service-role key → service_role only.
-- 2. mark_daily_absences(date) writes 'absent' attendance rows for all staff for
--    any date and was executable by anon (public key) and every user. Absences
--    now reduce payroll. Cron reaches it via process_daily_attendance_absences
--    (security definer, service role) → service_role only.
-- 3. process_daily_celebrations(date) is a cron engine (0047 meant to lock it;
--    a later redefinition re-granted it) → service_role only.
-- 4. Legacy get_staff_leaderboard(date, date, integer, boolean) overload was
--    executable by anon. The app uses the (text, text, uuid, ...) overload.
-- 5. Trigger functions exposed via /rest/v1/rpc → revoke.
-- 6. Mutable search_path on two functions.
-- 7. Duplicate index on students(mobile).
-- 8. payroll_lines policy: evaluate auth.uid() once per query, not per row.
-- 9. Stop new public functions from being executable by anon by default.
-- =============================================================================

revoke all on function public.delete_test_candidate(uuid) from public, anon, authenticated;
grant execute on function public.delete_test_candidate(uuid) to service_role;

revoke all on function public.mark_daily_absences(date) from public, anon, authenticated;
grant execute on function public.mark_daily_absences(date) to service_role;

revoke all on function public.process_daily_celebrations(date) from public, anon, authenticated;
grant execute on function public.process_daily_celebrations(date) to service_role;

revoke all on function public.get_staff_leaderboard(date, date, integer, boolean) from public, anon, authenticated;

revoke all on function public.trg_guard_profiles_update() from public, anon, authenticated;
revoke all on function public.default_super_admin_attendance_required() from public, anon, authenticated;

alter function public.haversine_distance(numeric, numeric, numeric, numeric) set search_path = public;
alter function public.trg_prevent_attendance_punch_delete() set search_path = public;

drop index if exists public.idx_students_mobile_btree;

drop policy if exists payroll_lines_select on public.payroll_lines;
create policy payroll_lines_select on public.payroll_lines
  for select to authenticated using (
    public.payroll_can_manage(user_id)
    or (
      user_id = (select auth.uid())
      and not is_excluded
      and exists (select 1 from public.payroll_runs r where r.id = run_id and r.status = 'finalised')
    )
  );

-- New functions created by migrations (role postgres) are no longer executable
-- by anon/PUBLIC unless a migration grants it explicitly (as 0047 does for the
-- public receipt/statement endpoints). authenticated keeps its default.
alter default privileges for role postgres in schema public revoke execute on functions from public, anon;
