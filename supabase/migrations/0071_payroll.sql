-- =============================================================================
-- Migration: 0071_payroll.sql
-- Description: Monthly payroll = base salary − attendance deduction + commission
--              (+ net commission adjustments for previously finalised months).
--
-- Business rules (confirmed with the owner, 2026-12-16):
--   * Attendance deduction is per WORKING day: daily rate = base ÷ working days
--     in the month (weekly offs and full-day holidays excluded; half-day
--     holidays still count as working days).
--       absent / unpaid leave = 1 day, half_day / half-day unpaid leave = 0.5,
--       paid leave, holiday, weekly_off, present, late, missing_checkout = 0.
--   * Every N late marks = 0.5 day (N = company_settings.payroll_lates_per_half_day,
--     0 disables).
--   * Working days with status 'pending' or no attendance row (and not covered by
--     approved leave) are UNRESOLVED and block finalising that line unless the
--     owner sets an override with a reason. Staff with attendance_required = false
--     never get attendance deductions.
--   * Days before profiles.joining_date or after staff_salary_settings.last_working_day
--     are deducted at the daily rate (pay only days employed).
--   * Commission rules are per staff member; the admin chooses per rule:
--       basis 'collections' (AED, valid receipts received_by the staff member,
--         dated by paid_at in the Dubai month, NET of VAT) with a percentage, or
--       basis 'admissions' (count of non-cancelled enrollments where they are
--         admission_staff_id, created in the Dubai month) with AED per sale;
--       mode 'above_target' (only the part above target) or
--       mode 'whole_once_target_hit' (whole amount once metric >= target).
--   * Finalised payroll is immutable. Voided receipts / cancelled enrollments /
--     back-dated receipts affecting an already-finalised month are netted into
--     the next run as an adjustment: recomputed commission (using the rules
--     snapshot stored on the finalised line) − paid commission − adjustments
--     already finalised for that month. Look-back: 12 months.
--   * Admin (within scope) may view lines, generate/refresh drafts and manage
--     commission rules. Only owner/super_admin sets base salary, overrides
--     unresolved days and finalises. Staff see only their own finalised lines.
--   * All money is numeric(12,2), rounded per component; no client-side maths.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Company setting: lates → half-day rule
-- -----------------------------------------------------------------------------
alter table public.company_settings
  add column if not exists payroll_lates_per_half_day integer not null default 3
    check (payroll_lates_per_half_day between 0 and 31);

-- -----------------------------------------------------------------------------
-- 2. Tables
-- -----------------------------------------------------------------------------
create table if not exists public.staff_salary_settings (
  user_id uuid primary key references public.profiles(id) on delete restrict,
  base_salary numeric(12,2) not null default 0 check (base_salary >= 0),
  last_working_day date,
  is_payroll_enabled boolean not null default true,
  notes text check (notes is null or length(notes) <= 500),
  created_by uuid not null references public.profiles(id),
  updated_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.staff_commission_rules (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  name text not null check (length(trim(name)) between 2 and 80),
  basis text not null check (basis in ('collections', 'admissions')),
  mode text not null check (mode in ('above_target', 'whole_once_target_hit')),
  target numeric(12,2) not null default 0 check (target >= 0),
  rate_percent numeric(5,2) check (rate_percent is null or (rate_percent > 0 and rate_percent <= 100)),
  amount_per_sale numeric(12,2) check (amount_per_sale is null or amount_per_sale > 0),
  effective_from date not null,
  effective_to date,
  is_active boolean not null default true,
  archive_reason text,
  archived_by uuid references public.profiles(id),
  archived_at timestamptz,
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint commission_rule_shape check (
    (basis = 'collections' and rate_percent is not null and amount_per_sale is null)
    or (basis = 'admissions' and amount_per_sale is not null and rate_percent is null
        and target = trunc(target))
  ),
  constraint commission_rule_dates check (effective_to is null or effective_to >= effective_from)
);

create index if not exists idx_commission_rules_user on public.staff_commission_rules(user_id);

create table if not exists public.payroll_runs (
  id uuid primary key default gen_random_uuid(),
  period_month date not null unique check (extract(day from period_month) = 1),
  status text not null default 'draft' check (status in ('draft', 'finalised')),
  created_by uuid not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  finalised_by uuid references public.profiles(id),
  finalised_at timestamptz
);

create table if not exists public.payroll_lines (
  id uuid primary key default gen_random_uuid(),
  run_id uuid not null references public.payroll_runs(id) on delete restrict,
  user_id uuid not null references public.profiles(id) on delete restrict,
  is_excluded boolean not null default false,
  base_salary numeric(12,2) not null default 0,
  working_days integer not null default 0,
  deduction_days numeric(6,2) not null default 0,
  absent_days numeric(6,2) not null default 0,
  half_days integer not null default 0,
  unpaid_leave_days numeric(6,2) not null default 0,
  not_employed_days integer not null default 0,
  late_days integer not null default 0,
  late_deduction_days numeric(6,2) not null default 0,
  unresolved_days integer not null default 0,
  unresolved_dates date[] not null default '{}',
  attendance_deduction numeric(12,2) not null default 0,
  collections_net numeric(12,2) not null default 0,
  admissions_count integer not null default 0,
  commission numeric(12,2) not null default 0,
  commission_breakdown jsonb not null default '[]'::jsonb,
  rules_snapshot jsonb not null default '[]'::jsonb,
  adjustments jsonb not null default '[]'::jsonb,
  adjustments_total numeric(12,2) not null default 0,
  net_pay numeric(12,2) not null default 0,
  override_unresolved boolean not null default false,
  override_reason text,
  override_by uuid references public.profiles(id),
  override_at timestamptz,
  computed_by uuid references public.profiles(id),
  computed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (run_id, user_id)
);

create index if not exists idx_payroll_lines_user on public.payroll_lines(user_id);

-- -----------------------------------------------------------------------------
-- 3. Immutability / no hard delete
-- -----------------------------------------------------------------------------
create or replace function public.trg_payroll_no_delete()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'Payroll records cannot be deleted. Archive instead.';
end;
$$;

create or replace function public.trg_payroll_run_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.status = 'finalised' then
    raise exception 'Payroll run for % is finalised and cannot be changed.', to_char(old.period_month, 'Mon YYYY');
  end if;
  if new.period_month is distinct from old.period_month then
    raise exception 'Payroll run month cannot be changed.';
  end if;
  return new;
end;
$$;

create or replace function public.trg_payroll_line_guard()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_status text;
begin
  select status into v_status from public.payroll_runs where id = coalesce(new.run_id, old.run_id);
  if v_status = 'finalised' then
    raise exception 'Payroll line belongs to a finalised run and cannot be changed.';
  end if;
  if tg_op = 'UPDATE' and (new.run_id is distinct from old.run_id or new.user_id is distinct from old.user_id) then
    raise exception 'Payroll line owner cannot be changed.';
  end if;
  return new;
end;
$$;

drop trigger if exists payroll_runs_no_delete on public.payroll_runs;
create trigger payroll_runs_no_delete before delete on public.payroll_runs
  for each row execute function public.trg_payroll_no_delete();
drop trigger if exists payroll_runs_guard on public.payroll_runs;
create trigger payroll_runs_guard before update on public.payroll_runs
  for each row execute function public.trg_payroll_run_guard();

drop trigger if exists payroll_lines_no_delete on public.payroll_lines;
create trigger payroll_lines_no_delete before delete on public.payroll_lines
  for each row execute function public.trg_payroll_no_delete();
drop trigger if exists payroll_lines_guard on public.payroll_lines;
create trigger payroll_lines_guard before insert or update on public.payroll_lines
  for each row execute function public.trg_payroll_line_guard();

drop trigger if exists commission_rules_no_delete on public.staff_commission_rules;
create trigger commission_rules_no_delete before delete on public.staff_commission_rules
  for each row execute function public.trg_payroll_no_delete();
drop trigger if exists salary_settings_no_delete on public.staff_salary_settings;
create trigger salary_settings_no_delete before delete on public.staff_salary_settings
  for each row execute function public.trg_payroll_no_delete();

-- -----------------------------------------------------------------------------
-- 4. Access helper
-- -----------------------------------------------------------------------------
-- True when the caller may see/manage payroll data of p_user:
-- owner/super_admin: everyone; admin: staff inside their scope (never self).
create or replace function public.payroll_can_manage(p_user uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
begin
  if v_uid is null then
    return false;
  end if;
  select role::text into v_role from public.profiles where id = v_uid and is_active = true;
  if v_role in ('super_admin', 'owner') then
    return true;
  end if;
  if v_role = 'admin' and p_user <> v_uid then
    return exists (
      select 1 from public.profiles t
      where t.id = p_user and t.role::text = 'staff'
        and t.id in (select vui.user_id from public.visible_user_ids() vui)
    );
  end if;
  return false;
end;
$$;

-- -----------------------------------------------------------------------------
-- 5. RLS (all writes go through SECURITY DEFINER RPCs below)
-- -----------------------------------------------------------------------------
alter table public.staff_salary_settings enable row level security;
alter table public.staff_commission_rules enable row level security;
alter table public.payroll_runs enable row level security;
alter table public.payroll_lines enable row level security;

drop policy if exists salary_settings_select on public.staff_salary_settings;
create policy salary_settings_select on public.staff_salary_settings
  for select to authenticated using (public.payroll_can_manage(user_id));

drop policy if exists commission_rules_select on public.staff_commission_rules;
create policy commission_rules_select on public.staff_commission_rules
  for select to authenticated using (public.payroll_can_manage(user_id));

drop policy if exists payroll_runs_select on public.payroll_runs;
create policy payroll_runs_select on public.payroll_runs
  for select to authenticated using (status = 'finalised' or public.is_admin_or_above());

drop policy if exists payroll_lines_select on public.payroll_lines;
create policy payroll_lines_select on public.payroll_lines
  for select to authenticated using (
    public.payroll_can_manage(user_id)
    or (
      user_id = auth.uid()
      and not is_excluded
      and exists (select 1 from public.payroll_runs r where r.id = run_id and r.status = 'finalised')
    )
  );

revoke insert, update, delete, truncate on public.staff_salary_settings from anon, authenticated;
revoke insert, update, delete, truncate on public.staff_commission_rules from anon, authenticated;
revoke insert, update, delete, truncate on public.payroll_runs from anon, authenticated;
revoke insert, update, delete, truncate on public.payroll_lines from anon, authenticated;
revoke all on public.staff_salary_settings, public.staff_commission_rules,
  public.payroll_runs, public.payroll_lines from anon;

-- -----------------------------------------------------------------------------
-- 6. Pure calculation functions (no table access — safe to expose, unit tested)
-- -----------------------------------------------------------------------------
-- Commission for a set of rules (jsonb array of rule snapshots) and metrics.
-- Returns {"total": numeric, "breakdown": [{...rule, "metric": x, "amount": y}]}.
create or replace function public.payroll_commission_from_rules(
  p_rules jsonb,
  p_collections_net numeric,
  p_admissions integer
)
returns jsonb
language plpgsql
immutable
set search_path = public
as $$
declare
  r jsonb;
  v_basis text;
  v_mode text;
  v_target numeric(12,2);
  v_rate numeric(5,2);
  v_per_sale numeric(12,2);
  v_metric numeric(14,2);
  v_amount numeric(12,2);
  v_total numeric(12,2) := 0;
  v_breakdown jsonb := '[]'::jsonb;
begin
  for r in select value from jsonb_array_elements(coalesce(p_rules, '[]'::jsonb))
  loop
    v_basis := r->>'basis';
    v_mode := r->>'mode';
    v_target := coalesce((r->>'target')::numeric, 0);
    v_rate := (r->>'rate_percent')::numeric;
    v_per_sale := (r->>'amount_per_sale')::numeric;

    if v_basis = 'collections' then
      v_metric := coalesce(p_collections_net, 0);
      if v_mode = 'above_target' then
        v_amount := round(greatest(v_metric - v_target, 0) * coalesce(v_rate, 0) / 100, 2);
      elsif v_mode = 'whole_once_target_hit' then
        v_amount := case when v_metric >= v_target then round(v_metric * coalesce(v_rate, 0) / 100, 2) else 0 end;
      else
        raise exception 'Unknown commission mode %', v_mode;
      end if;
    elsif v_basis = 'admissions' then
      v_metric := coalesce(p_admissions, 0);
      if v_mode = 'above_target' then
        v_amount := round(greatest(v_metric - v_target, 0) * coalesce(v_per_sale, 0), 2);
      elsif v_mode = 'whole_once_target_hit' then
        v_amount := case when v_metric >= v_target then round(v_metric * coalesce(v_per_sale, 0), 2) else 0 end;
      else
        raise exception 'Unknown commission mode %', v_mode;
      end if;
    else
      raise exception 'Unknown commission basis %', v_basis;
    end if;

    v_total := v_total + v_amount;
    v_breakdown := v_breakdown || jsonb_build_array(
      r || jsonb_build_object('metric', v_metric, 'amount', v_amount)
    );
  end loop;

  return jsonb_build_object('total', v_total, 'breakdown', v_breakdown);
end;
$$;

-- Attendance deduction in AED (capped at base; 0 when no working days).
create or replace function public.payroll_attendance_deduction(
  p_base numeric,
  p_working_days integer,
  p_deduction_days numeric
)
returns numeric
language sql
immutable
set search_path = public
as $$
  select case
    when coalesce(p_working_days, 0) <= 0 or coalesce(p_base, 0) <= 0 then 0::numeric(12,2)
    else least(
      round(p_base * least(greatest(coalesce(p_deduction_days, 0), 0), p_working_days) / p_working_days, 2),
      p_base
    )::numeric(12,2)
  end;
$$;

-- Half days deducted for late marks.
create or replace function public.payroll_late_deduction_days(p_late_days integer, p_lates_per_half_day integer)
returns numeric
language sql
immutable
set search_path = public
as $$
  select case
    when coalesce(p_lates_per_half_day, 0) <= 0 then 0::numeric(6,2)
    else (floor(coalesce(p_late_days, 0)::numeric / p_lates_per_half_day) * 0.5)::numeric(6,2)
  end;
$$;

-- -----------------------------------------------------------------------------
-- 7. Internal data functions (NOT executable by app users)
-- -----------------------------------------------------------------------------
create or replace function public.payroll_month_start(p_month date)
returns timestamptz
language sql
immutable
set search_path = public
as $$
  select (date_trunc('month', p_month)::date)::timestamp at time zone 'Asia/Dubai';
$$;

create or replace function public.payroll_collections_net(p_user uuid, p_month date)
returns numeric
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(p.amount - coalesce(p.vat_amount, 0)), 0)::numeric(12,2)
  from public.payments p
  where p.received_by = p_user
    and p.status = 'valid'
    and p.paid_at >= public.payroll_month_start(p_month)
    and p.paid_at < public.payroll_month_start((date_trunc('month', p_month) + interval '1 month')::date);
$$;

create or replace function public.payroll_admissions_count(p_user uuid, p_month date)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::int
  from public.enrollments e
  where e.admission_staff_id = p_user
    and e.status::text <> 'cancelled'
    and e.created_at >= public.payroll_month_start(p_month)
    and e.created_at < public.payroll_month_start((date_trunc('month', p_month) + interval '1 month')::date);
$$;

create or replace function public.payroll_attendance_summary(p_user uuid, p_month date)
returns table (
  working_days integer,
  deduction_days numeric,
  absent_days numeric,
  half_days integer,
  unpaid_leave_days numeric,
  not_employed_days integer,
  late_days integer,
  late_deduction_days numeric,
  unresolved_days integer,
  unresolved_dates date[]
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_start date := date_trunc('month', p_month)::date;
  v_end date := (date_trunc('month', p_month) + interval '1 month - 1 day')::date;
  v_today date := (now() at time zone 'Asia/Dubai')::date;
  v_weekly_off integer[];
  v_office uuid;
  v_required boolean;
  v_joining date;
  v_lwd date;
  v_lates_rule integer;
  d date;
  v_status text;
  v_leave_type text;
  v_leave_half boolean;
  v_w numeric;
  v_working integer := 0;
  v_deduct numeric := 0;
  v_absent numeric := 0;
  v_half integer := 0;
  v_unpaid numeric := 0;
  v_not_emp integer := 0;
  v_late integer := 0;
  v_late_ded numeric := 0;
  v_unres integer := 0;
  v_unres_dates date[] := '{}';
begin
  select coalesce(sas.weekly_off, cs.attendance_default_weekly_off, '{0}'::integer[]),
         sas.office_id,
         coalesce(sas.attendance_required, true),
         coalesce(cs.payroll_lates_per_half_day, 0)
    into v_weekly_off, v_office, v_required, v_lates_rule
  from (select 1) one
  left join public.staff_attendance_settings sas on sas.user_id = p_user
  left join public.company_settings cs on cs.singleton = true;

  select p.joining_date into v_joining from public.profiles p where p.id = p_user;
  select s.last_working_day into v_lwd from public.staff_salary_settings s where s.user_id = p_user;

  for d in select generate_series(v_start, v_end, interval '1 day')::date
  loop
    -- Non-working: weekly off or full-day holiday (for all offices or this office)
    continue when extract(dow from d)::int = any(v_weekly_off);
    continue when exists (
      select 1 from public.holidays h
      where h.date = d
        and coalesce(h.half_day, false) = false
        and (h.office_id is null or h.office_id = v_office)
    );

    v_working := v_working + 1;

    if (v_joining is not null and d < v_joining) or (v_lwd is not null and d > v_lwd) then
      v_not_emp := v_not_emp + 1;
      v_deduct := v_deduct + 1;
      continue;
    end if;

    continue when not v_required;

    select ad.status into v_status
    from public.attendance_days ad
    where ad.user_id = p_user and ad.date = d;

    if v_status in ('present', 'late', 'missing_checkout') then
      if v_status = 'late' then
        v_late := v_late + 1;
      end if;
      continue;
    end if;

    continue when v_status in ('holiday', 'weekly_off');

    -- Approved leave covering the day (unpaid wins if overlapping requests exist)
    select lr.type, lr.half_day into v_leave_type, v_leave_half
    from public.leave_requests lr
    where lr.user_id = p_user
      and lr.status = 'approved'
      and d between lr.from_date and lr.to_date
    order by (lr.type = 'unpaid') desc, lr.half_day asc
    limit 1;

    if found then
      if v_leave_type = 'unpaid' then
        v_w := case when v_leave_half then 0.5 else 1 end;
        v_unpaid := v_unpaid + v_w;
        v_deduct := v_deduct + v_w;
      end if;
      continue;
    end if;

    if v_status = 'half_day' then
      v_half := v_half + 1;
      v_deduct := v_deduct + 0.5;
    elsif v_status = 'absent' then
      v_absent := v_absent + 1;
      v_deduct := v_deduct + 1;
    else
      -- 'pending', 'on_leave' without an approved request, no row, or day not yet over
      v_unres := v_unres + 1;
      v_unres_dates := v_unres_dates || d;
    end if;
  end loop;

  v_late_ded := public.payroll_late_deduction_days(v_late, v_lates_rule);

  return query select
    v_working,
    least(v_deduct + v_late_ded, v_working::numeric)::numeric(6,2),
    v_absent::numeric(6,2),
    v_half,
    v_unpaid::numeric(6,2),
    v_not_emp,
    v_late,
    v_late_ded::numeric(6,2),
    v_unres,
    v_unres_dates;
end;
$$;

-- Rules effective at any point in the month, as a snapshot array.
create or replace function public.payroll_rules_snapshot(p_user uuid, p_month date)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', r.id,
      'name', r.name,
      'basis', r.basis,
      'mode', r.mode,
      'target', r.target,
      'rate_percent', r.rate_percent,
      'amount_per_sale', r.amount_per_sale
    ) order by r.created_at), '[]'::jsonb)
  from public.staff_commission_rules r
  where r.user_id = p_user
    and r.is_active
    and r.effective_from <= (date_trunc('month', p_month) + interval '1 month - 1 day')::date
    and (r.effective_to is null or r.effective_to >= date_trunc('month', p_month)::date);
$$;

-- Recompute and upsert one line of a DRAFT run. Caller must have checked access.
create or replace function public.payroll_refresh_line(p_run_id uuid, p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_run public.payroll_runs%rowtype;
  v_base numeric(12,2);
  v_att record;
  v_deduction numeric(12,2);
  v_coll numeric(12,2);
  v_adm integer;
  v_rules jsonb;
  v_comm jsonb;
  v_comm_total numeric(12,2);
  v_adjustments jsonb := '[]'::jsonb;
  v_adj_total numeric(12,2) := 0;
  l record;
  v_now_comm numeric(12,2);
  v_prior numeric(12,2);
  v_delta numeric(12,2);
  v_voided jsonb;
  v_late jsonb;
begin
  select * into v_run from public.payroll_runs where id = p_run_id;
  if v_run.id is null then
    raise exception 'Payroll run not found';
  end if;
  if v_run.status <> 'draft' then
    raise exception 'Payroll run is finalised';
  end if;

  select coalesce(s.base_salary, 0) into v_base
  from public.staff_salary_settings s where s.user_id = p_user;
  v_base := coalesce(v_base, 0);

  select * into v_att from public.payroll_attendance_summary(p_user, v_run.period_month);
  v_deduction := public.payroll_attendance_deduction(v_base, v_att.working_days, v_att.deduction_days);

  v_coll := public.payroll_collections_net(p_user, v_run.period_month);
  v_adm := public.payroll_admissions_count(p_user, v_run.period_month);
  v_rules := public.payroll_rules_snapshot(p_user, v_run.period_month);
  v_comm := public.payroll_commission_from_rules(v_rules, v_coll, v_adm);
  v_comm_total := (v_comm->>'total')::numeric;

  -- Net adjustments for earlier finalised months (voids, cancellations, back-dated receipts)
  for l in
    select pl.id, pl.commission, pl.rules_snapshot, pr.period_month, pr.finalised_at
    from public.payroll_lines pl
    join public.payroll_runs pr on pr.id = pl.run_id
    where pl.user_id = p_user
      and not pl.is_excluded
      and pr.status = 'finalised'
      and pr.period_month < v_run.period_month
      and pr.period_month >= (v_run.period_month - interval '12 months')::date
    order by pr.period_month
  loop
    v_now_comm := (public.payroll_commission_from_rules(
      l.rules_snapshot,
      public.payroll_collections_net(p_user, l.period_month),
      public.payroll_admissions_count(p_user, l.period_month)
    )->>'total')::numeric;

    select coalesce(sum((a.value->>'amount')::numeric), 0) into v_prior
    from public.payroll_lines pl2
    join public.payroll_runs r2 on r2.id = pl2.run_id
    cross join lateral jsonb_array_elements(pl2.adjustments) a
    where pl2.user_id = p_user
      and r2.status = 'finalised'
      and r2.id <> p_run_id
      and a.value->>'source_month' = l.period_month::text;

    v_delta := v_now_comm - l.commission - v_prior;

    if v_delta <> 0 then
      select coalesce(jsonb_agg(p.receipt_no order by p.receipt_no), '[]'::jsonb) into v_voided
      from (
        select p.receipt_no from public.payments p
        where p.received_by = p_user and p.status = 'void'
          and p.voided_at > l.finalised_at
          and p.paid_at >= public.payroll_month_start(l.period_month)
          and p.paid_at < public.payroll_month_start((l.period_month + interval '1 month')::date)
        limit 50
      ) p;

      select coalesce(jsonb_agg(p.receipt_no order by p.receipt_no), '[]'::jsonb) into v_late
      from (
        select p.receipt_no from public.payments p
        where p.received_by = p_user and p.status = 'valid'
          and p.recorded_at > l.finalised_at
          and p.paid_at >= public.payroll_month_start(l.period_month)
          and p.paid_at < public.payroll_month_start((l.period_month + interval '1 month')::date)
        limit 50
      ) p;

      v_adjustments := v_adjustments || jsonb_build_array(jsonb_build_object(
        'source_month', l.period_month::text,
        'amount', v_delta,
        'paid_commission', l.commission,
        'recomputed_commission', v_now_comm,
        'prior_adjustments', v_prior,
        'voided_receipts', v_voided,
        'backdated_receipts', v_late
      ));
      v_adj_total := v_adj_total + v_delta;
    end if;
  end loop;

  insert into public.payroll_lines as pl (
    run_id, user_id, is_excluded, base_salary,
    working_days, deduction_days, absent_days, half_days, unpaid_leave_days,
    not_employed_days, late_days, late_deduction_days, unresolved_days, unresolved_dates,
    attendance_deduction, collections_net, admissions_count,
    commission, commission_breakdown, rules_snapshot,
    adjustments, adjustments_total, net_pay,
    computed_by, computed_at, updated_at
  ) values (
    p_run_id, p_user, false, v_base,
    v_att.working_days, v_att.deduction_days, v_att.absent_days, v_att.half_days, v_att.unpaid_leave_days,
    v_att.not_employed_days, v_att.late_days, v_att.late_deduction_days, v_att.unresolved_days, v_att.unresolved_dates,
    v_deduction, v_coll, v_adm,
    v_comm_total, v_comm->'breakdown', v_rules,
    v_adjustments, v_adj_total, (v_base - v_deduction + v_comm_total + v_adj_total),
    auth.uid(), now(), now()
  )
  on conflict (run_id, user_id) do update set
    is_excluded = false,
    base_salary = excluded.base_salary,
    working_days = excluded.working_days,
    deduction_days = excluded.deduction_days,
    absent_days = excluded.absent_days,
    half_days = excluded.half_days,
    unpaid_leave_days = excluded.unpaid_leave_days,
    not_employed_days = excluded.not_employed_days,
    late_days = excluded.late_days,
    late_deduction_days = excluded.late_deduction_days,
    unresolved_days = excluded.unresolved_days,
    unresolved_dates = excluded.unresolved_dates,
    attendance_deduction = excluded.attendance_deduction,
    collections_net = excluded.collections_net,
    admissions_count = excluded.admissions_count,
    commission = excluded.commission,
    commission_breakdown = excluded.commission_breakdown,
    rules_snapshot = excluded.rules_snapshot,
    adjustments = excluded.adjustments,
    adjustments_total = excluded.adjustments_total,
    net_pay = excluded.net_pay,
    -- An override only covers the dates it was given for
    override_unresolved = case
      when pl.unresolved_dates = excluded.unresolved_dates then pl.override_unresolved else false end,
    computed_by = excluded.computed_by,
    computed_at = excluded.computed_at,
    updated_at = now();
end;
$$;

-- Users that belong in a month's payroll.
create or replace function public.payroll_eligible_users(p_month date)
returns table (user_id uuid)
language sql
stable
security definer
set search_path = public
as $$
  select p.id
  from public.profiles p
  join public.staff_salary_settings s on s.user_id = p.id
  where s.is_payroll_enabled
    and (p.joining_date is null
         or p.joining_date <= (date_trunc('month', p_month) + interval '1 month - 1 day')::date)
    and (s.last_working_day is null or s.last_working_day >= date_trunc('month', p_month)::date)
    and (p.is_active or s.last_working_day is not null);
$$;

-- -----------------------------------------------------------------------------
-- 8. App RPCs
-- -----------------------------------------------------------------------------
create or replace function public.payroll_upsert_salary(
  p_user uuid,
  p_base_salary numeric,
  p_last_working_day date default null,
  p_is_payroll_enabled boolean default true,
  p_notes text default null
)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Only the owner can set salaries';
  end if;
  if p_base_salary is null or p_base_salary < 0 or p_base_salary > 9999999999.99 then
    raise exception 'Base salary must be between 0 and 9,999,999,999.99';
  end if;
  if p_base_salary <> round(p_base_salary, 2) then
    raise exception 'Base salary can have at most 2 decimal places';
  end if;
  if not exists (select 1 from public.profiles where id = p_user) then
    raise exception 'Staff member not found';
  end if;

  insert into public.staff_salary_settings as s (
    user_id, base_salary, last_working_day, is_payroll_enabled, notes, created_by, updated_by
  ) values (
    p_user, p_base_salary, p_last_working_day, coalesce(p_is_payroll_enabled, true),
    nullif(trim(p_notes), ''), auth.uid(), auth.uid()
  )
  on conflict (user_id) do update set
    base_salary = excluded.base_salary,
    last_working_day = excluded.last_working_day,
    is_payroll_enabled = excluded.is_payroll_enabled,
    notes = excluded.notes,
    updated_by = auth.uid(),
    updated_at = now();
end;
$$;

create or replace function public.payroll_create_commission_rule(
  p_user uuid,
  p_name text,
  p_basis text,
  p_mode text,
  p_target numeric,
  p_rate_percent numeric,
  p_amount_per_sale numeric,
  p_effective_from date,
  p_effective_to date default null
)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_id uuid;
begin
  if not public.payroll_can_manage(p_user) then
    raise exception 'Permission denied for this staff member';
  end if;
  if p_effective_from is null then
    raise exception 'Effective-from date is required';
  end if;

  insert into public.staff_commission_rules (
    user_id, name, basis, mode, target, rate_percent, amount_per_sale,
    effective_from, effective_to, created_by
  ) values (
    p_user, trim(p_name), p_basis, p_mode, coalesce(p_target, 0),
    case when p_basis = 'collections' then p_rate_percent end,
    case when p_basis = 'admissions' then p_amount_per_sale end,
    p_effective_from, p_effective_to, auth.uid()
  )
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.payroll_archive_commission_rule(p_rule_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_user uuid;
begin
  select user_id into v_user from public.staff_commission_rules where id = p_rule_id and is_active;
  if v_user is null then
    raise exception 'Active rule not found';
  end if;
  if not public.payroll_can_manage(v_user) then
    raise exception 'Permission denied for this staff member';
  end if;
  if p_reason is null or length(trim(p_reason)) < 3 then
    raise exception 'A reason is required';
  end if;
  update public.staff_commission_rules
  set is_active = false, archive_reason = trim(p_reason), archived_by = auth.uid(), archived_at = now()
  where id = p_rule_id;
end;
$$;

create or replace function public.payroll_set_lates_rule(p_lates_per_half_day integer)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Only the owner can change payroll settings';
  end if;
  if p_lates_per_half_day is null or p_lates_per_half_day < 0 or p_lates_per_half_day > 31 then
    raise exception 'Value must be between 0 and 31';
  end if;
  update public.company_settings set payroll_lates_per_half_day = p_lates_per_half_day
  where singleton = true;
end;
$$;

-- Create (if needed) and refresh the draft run for a month. Admins refresh only
-- staff in their scope; the owner refreshes everyone.
create or replace function public.generate_payroll_run(p_month date)
returns uuid
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_month date := date_trunc('month', p_month)::date;
  v_run public.payroll_runs%rowtype;
  v_user uuid;
begin
  if not public.is_admin_or_above() then
    raise exception 'Permission denied';
  end if;
  if p_month is null then
    raise exception 'Month is required';
  end if;
  if v_month > date_trunc('month', (now() at time zone 'Asia/Dubai'))::date then
    raise exception 'Cannot run payroll for a future month';
  end if;
  if exists (select 1 from public.payroll_runs where status = 'finalised' and period_month > v_month) then
    raise exception 'A later month is already finalised';
  end if;

  insert into public.payroll_runs (period_month, created_by)
  values (v_month, auth.uid())
  on conflict (period_month) do nothing;

  select * into v_run from public.payroll_runs where period_month = v_month for update;
  if v_run.status = 'finalised' then
    raise exception 'Payroll for this month is already finalised';
  end if;

  for v_user in select e.user_id from public.payroll_eligible_users(v_month) e
  loop
    if public.payroll_can_manage(v_user) then
      perform public.payroll_refresh_line(v_run.id, v_user);
    end if;
  end loop;

  -- Lines for people no longer eligible are kept but excluded (no hard delete)
  update public.payroll_lines pl
  set is_excluded = true, updated_at = now()
  where pl.run_id = v_run.id
    and not pl.is_excluded
    and public.payroll_can_manage(pl.user_id)
    and pl.user_id not in (select e.user_id from public.payroll_eligible_users(v_month) e);

  update public.payroll_runs set updated_at = now() where id = v_run.id;
  return v_run.id;
end;
$$;

create or replace function public.payroll_set_override(p_line_id uuid, p_override boolean, p_reason text)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Only the owner can override attendance gaps';
  end if;
  if coalesce(p_override, false) and (p_reason is null or length(trim(p_reason)) < 3) then
    raise exception 'A reason is required';
  end if;
  update public.payroll_lines
  set override_unresolved = coalesce(p_override, false),
      override_reason = case when coalesce(p_override, false) then trim(p_reason) end,
      override_by = case when coalesce(p_override, false) then auth.uid() end,
      override_at = case when coalesce(p_override, false) then now() end,
      updated_at = now()
  where id = p_line_id;
  if not found then
    raise exception 'Payroll line not found';
  end if;
end;
$$;

create or replace function public.finalise_payroll_run(p_run_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_run public.payroll_runs%rowtype;
  v_user uuid;
  v_blocked integer;
begin
  if not public.is_super_admin() then
    raise exception 'Only the owner can finalise payroll';
  end if;

  select * into v_run from public.payroll_runs where id = p_run_id for update;
  if v_run.id is null then
    raise exception 'Payroll run not found';
  end if;
  if v_run.status = 'finalised' then
    raise exception 'Payroll for this month is already finalised';
  end if;
  if (v_run.period_month + interval '1 month')::date > (now() at time zone 'Asia/Dubai')::date then
    raise exception 'The month has not ended yet';
  end if;
  if exists (select 1 from public.payroll_runs where status = 'draft' and period_month < v_run.period_month) then
    raise exception 'Finalise earlier months first';
  end if;

  -- Recompute everything so the finalised figures reflect the latest data
  for v_user in select e.user_id from public.payroll_eligible_users(v_run.period_month) e
  loop
    perform public.payroll_refresh_line(v_run.id, v_user);
  end loop;
  update public.payroll_lines pl
  set is_excluded = true, updated_at = now()
  where pl.run_id = v_run.id and not pl.is_excluded
    and pl.user_id not in (select e.user_id from public.payroll_eligible_users(v_run.period_month) e);

  select count(*) into v_blocked
  from public.payroll_lines
  where run_id = v_run.id and not is_excluded and unresolved_days > 0 and not override_unresolved;
  if v_blocked > 0 then
    raise exception '% staff member(s) have unresolved attendance days. Fix attendance or override.', v_blocked;
  end if;

  update public.payroll_runs
  set status = 'finalised', finalised_by = auth.uid(), finalised_at = now(), updated_at = now()
  where id = v_run.id;
end;
$$;

-- Totals for the lines the CALLER can see (security invoker → RLS applies).
create or replace function public.payroll_run_totals(p_run_id uuid)
returns table (
  staff_count integer,
  base_total numeric,
  deduction_total numeric,
  commission_total numeric,
  adjustments_total numeric,
  net_total numeric,
  blocked_count integer
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    count(*)::int,
    coalesce(sum(base_salary), 0)::numeric(14,2),
    coalesce(sum(attendance_deduction), 0)::numeric(14,2),
    coalesce(sum(commission), 0)::numeric(14,2),
    coalesce(sum(adjustments_total), 0)::numeric(14,2),
    coalesce(sum(net_pay), 0)::numeric(14,2),
    (count(*) filter (where unresolved_days > 0 and not override_unresolved))::int
  from public.payroll_lines
  where run_id = p_run_id and not is_excluded;
$$;

-- -----------------------------------------------------------------------------
-- 9. Function privileges
-- -----------------------------------------------------------------------------
revoke all on function public.payroll_month_start(date) from public, anon, authenticated;
revoke all on function public.payroll_collections_net(uuid, date) from public, anon, authenticated;
revoke all on function public.payroll_admissions_count(uuid, date) from public, anon, authenticated;
revoke all on function public.payroll_attendance_summary(uuid, date) from public, anon, authenticated;
revoke all on function public.payroll_rules_snapshot(uuid, date) from public, anon, authenticated;
revoke all on function public.payroll_refresh_line(uuid, uuid) from public, anon, authenticated;
revoke all on function public.payroll_eligible_users(date) from public, anon, authenticated;
revoke all on function public.trg_payroll_no_delete() from public, anon, authenticated;
revoke all on function public.trg_payroll_run_guard() from public, anon, authenticated;
revoke all on function public.trg_payroll_line_guard() from public, anon, authenticated;

revoke all on function public.payroll_can_manage(uuid) from public, anon;
revoke all on function public.payroll_commission_from_rules(jsonb, numeric, integer) from public, anon;
revoke all on function public.payroll_attendance_deduction(numeric, integer, numeric) from public, anon;
revoke all on function public.payroll_late_deduction_days(integer, integer) from public, anon;
revoke all on function public.payroll_upsert_salary(uuid, numeric, date, boolean, text) from public, anon;
revoke all on function public.payroll_create_commission_rule(uuid, text, text, text, numeric, numeric, numeric, date, date) from public, anon;
revoke all on function public.payroll_archive_commission_rule(uuid, text) from public, anon;
revoke all on function public.payroll_set_lates_rule(integer) from public, anon;
revoke all on function public.generate_payroll_run(date) from public, anon;
revoke all on function public.payroll_set_override(uuid, boolean, text) from public, anon;
revoke all on function public.finalise_payroll_run(uuid) from public, anon;
revoke all on function public.payroll_run_totals(uuid) from public, anon;

grant execute on function public.payroll_can_manage(uuid) to authenticated;
grant execute on function public.payroll_commission_from_rules(jsonb, numeric, integer) to authenticated;
grant execute on function public.payroll_attendance_deduction(numeric, integer, numeric) to authenticated;
grant execute on function public.payroll_late_deduction_days(integer, integer) to authenticated;
grant execute on function public.payroll_upsert_salary(uuid, numeric, date, boolean, text) to authenticated;
grant execute on function public.payroll_create_commission_rule(uuid, text, text, text, numeric, numeric, numeric, date, date) to authenticated;
grant execute on function public.payroll_archive_commission_rule(uuid, text) to authenticated;
grant execute on function public.payroll_set_lates_rule(integer) to authenticated;
grant execute on function public.generate_payroll_run(date) to authenticated;
grant execute on function public.payroll_set_override(uuid, boolean, text) to authenticated;
grant execute on function public.finalise_payroll_run(uuid) to authenticated;
grant execute on function public.payroll_run_totals(uuid) to authenticated;
