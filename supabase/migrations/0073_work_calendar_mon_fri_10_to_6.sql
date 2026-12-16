-- =============================================================================
-- Migration: 0073_work_calendar_mon_fri_10_to_6.sql
-- Company work calendar confirmed by the owner (2026-12-16):
--   * Working days Monday–Friday (weekly off: Saturday = 6, Sunday = 0)
--   * Shift 10:00–18:00, late after 10:15 (15 grace minutes)
-- Applies it as the company default, to every existing staff attendance
-- setting, and as the column defaults for staff added later.
-- Past attendance_days rows are not recalculated.
-- =============================================================================

update public.company_settings
set attendance_default_weekly_off = '{0,6}'
where singleton = true;

alter table public.company_settings
  alter column attendance_default_weekly_off set default '{0,6}';

update public.staff_attendance_settings
set weekly_off = '{0,6}',
    shift_start = '10:00:00',
    shift_end = '18:00:00',
    grace_minutes = 15,
    updated_at = now();

alter table public.staff_attendance_settings
  alter column weekly_off set default '{0,6}',
  alter column shift_start set default '10:00:00',
  alter column shift_end set default '18:00:00',
  alter column grace_minutes set default 15;
