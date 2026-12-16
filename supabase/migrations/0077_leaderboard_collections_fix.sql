-- 0077: Leaderboard collections were inflated and period bounds were 4h off.
--
-- 1. current_stats/prev_stats LEFT JOINed enrollments AND payments to each staff
--    row, then summed payments, so every payment counted once per enrollment in
--    the period (3 admissions + AED 10,000 collected showed AED 30,000).
--    Admissions and collections are now aggregated independently.
-- 2. `now() at time zone 'Asia/Dubai'` is a Dubai wall-clock timestamp but was
--    stored in a timestamptz (read back as UTC), so periods began at 04:00 Dubai.
--    Bounds are now computed on the wall clock and converted with
--    `at time zone 'Asia/Dubai'`.
-- Signature, grants and output columns are unchanged.

CREATE OR REPLACE FUNCTION public.get_staff_leaderboard(p_period text DEFAULT 'this_month'::text, p_metric text DEFAULT 'collections'::text, p_team_id uuid DEFAULT NULL::uuid, p_custom_from timestamp with time zone DEFAULT NULL::timestamp with time zone, p_custom_to timestamp with time zone DEFAULT NULL::timestamp with time zone, p_include_test boolean DEFAULT false)
 RETURNS TABLE(user_id uuid, full_name text, first_name text, avatar_url text, job_title text, admissions_count integer, collections_amount numeric, rank integer, prev_rank integer, rank_delta integer, value_delta numeric, is_self boolean)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  v_caller_id uuid := auth.uid();
  v_caller_role text;
  v_show_aed boolean := false;
  v_from timestamptz;
  v_to timestamptz;
  v_prev_from timestamptz;
  v_prev_to timestamptz;
  v_local timestamp := now() at time zone 'Asia/Dubai'; -- Dubai wall clock
  v_clean_metric text := coalesce(nullif(trim(p_metric), ''), 'collections');
  v_clean_period text := coalesce(nullif(trim(p_period), ''), 'this_month');
begin
  if v_caller_id is null then
    raise exception 'Authentication required';
  end if;

  select role into v_caller_role from public.profiles where id = v_caller_id;
  if v_caller_role is null then
    raise exception 'Profile not found';
  end if;

  if v_caller_role in ('admin', 'super_admin', 'owner') then
    v_show_aed := true;
  else
    select coalesce(show_aed_to_staff, false) into v_show_aed
    from public.company_settings
    where singleton = true;
  end if;

  if v_clean_period = 'this_month' then
    v_from := (date_trunc('month', v_local)) at time zone 'Asia/Dubai';
    v_to := ((date_trunc('month', v_local) + interval '1 month') - interval '1 microsecond') at time zone 'Asia/Dubai';
    v_prev_from := (date_trunc('month', v_local - interval '1 month')) at time zone 'Asia/Dubai';
    v_prev_to := (date_trunc('month', v_local) - interval '1 microsecond') at time zone 'Asia/Dubai';
  elsif v_clean_period = 'last_month' then
    v_from := (date_trunc('month', v_local - interval '1 month')) at time zone 'Asia/Dubai';
    v_to := (date_trunc('month', v_local) - interval '1 microsecond') at time zone 'Asia/Dubai';
    v_prev_from := (date_trunc('month', v_local - interval '2 months')) at time zone 'Asia/Dubai';
    v_prev_to := (date_trunc('month', v_local - interval '1 month') - interval '1 microsecond') at time zone 'Asia/Dubai';
  elsif v_clean_period = 'this_quarter' then
    v_from := (date_trunc('quarter', v_local)) at time zone 'Asia/Dubai';
    v_to := ((date_trunc('quarter', v_local) + interval '3 months') - interval '1 microsecond') at time zone 'Asia/Dubai';
    v_prev_from := (date_trunc('quarter', v_local - interval '3 months')) at time zone 'Asia/Dubai';
    v_prev_to := (date_trunc('quarter', v_local) - interval '1 microsecond') at time zone 'Asia/Dubai';
  elsif v_clean_period = 'this_year' then
    v_from := (date_trunc('year', v_local)) at time zone 'Asia/Dubai';
    v_to := ((date_trunc('year', v_local) + interval '1 year') - interval '1 microsecond') at time zone 'Asia/Dubai';
    v_prev_from := (date_trunc('year', v_local - interval '1 year')) at time zone 'Asia/Dubai';
    v_prev_to := (date_trunc('year', v_local) - interval '1 microsecond') at time zone 'Asia/Dubai';
  elsif v_clean_period = 'custom' then
    if p_custom_from is null or p_custom_to is null then
      raise exception 'Custom date range requires both start and end timestamps';
    end if;
    v_from := p_custom_from;
    v_to := p_custom_to;
    v_prev_from := v_from - (v_to - v_from);
    v_prev_to := v_from - interval '1 microsecond';
  else
    v_from := (date_trunc('month', v_local)) at time zone 'Asia/Dubai';
    v_to := ((date_trunc('month', v_local) + interval '1 month') - interval '1 microsecond') at time zone 'Asia/Dubai';
    v_prev_from := (date_trunc('month', v_local - interval '1 month')) at time zone 'Asia/Dubai';
    v_prev_to := (date_trunc('month', v_local) - interval '1 microsecond') at time zone 'Asia/Dubai';
  end if;

  return query
  with eligible_staff as (
    select
      p.id as staff_id,
      p.full_name,
      split_part(trim(p.full_name), ' ', 1) as f_name,
      p.avatar_url,
      p.job_title
    from public.profiles p
    where p.is_active = true
      and p.is_sales_team = true -- ONLY ACTIVE SALES TEAM MEMBERS
      and coalesce(p.is_support, false) = false
      and (
        p_include_test
        or (
          coalesce(p.work_email, '') not like '%@test.edubridge.local'
          and coalesce(p.work_email, '') not like '%@example.com'
          and coalesce(p.full_name, '') not ilike '%test%'
          and coalesce(p.full_name, '') not ilike 'smoke staff%'
          and coalesce(p.full_name, '') not ilike 'doc staff%'
          and coalesce(p.full_name, '') not ilike 'pw_%'
        )
      )
      and (
        case
          when v_caller_role = 'staff' then true
          when v_caller_role = 'admin' then
            case
              when p_team_id is not null then p.id in (select vui.user_id from public.visible_user_ids() vui)
              else true
            end
          when v_caller_role in ('super_admin', 'owner') then
            case
              when p_team_id is not null then (
                p.id = p_team_id
                or p.id in (select tm from public.team_member_ids(p_team_id) tm)
              )
              else true
            end
          else false
        end
      )
  ),
  current_stats as (
    -- Admissions and collections are aggregated separately: joining both to the
    -- staff row before GROUP BY multiplied each payment by the number of
    -- enrollments in the period (and vice versa).
    select
      es.staff_id,
      coalesce(adm.cnt, 0)::int as adm_cnt,
      adm.latest as adm_latest_ts,
      coalesce(col.amt, 0.00)::numeric(12,2) as col_amt,
      col.latest as col_latest_ts
    from eligible_staff es
    left join lateral (
      select count(*) as cnt, max(e.created_at) as latest
      from public.enrollments e
      where e.admission_staff_id = es.staff_id
        and e.created_at >= v_from
        and e.created_at <= v_to
    ) adm on true
    left join lateral (
      select sum(pay.amount) as amt, max(pay.paid_at) as latest
      from public.payments pay
      where pay.received_by = es.staff_id
        and pay.status = 'valid'
        and pay.paid_at >= v_from
        and pay.paid_at <= v_to
    ) col on true
  ),
  prev_stats as (
    -- Admissions and collections are aggregated separately: joining both to the
    -- staff row before GROUP BY multiplied each payment by the number of
    -- enrollments in the period (and vice versa).
    select
      es.staff_id,
      coalesce(adm.cnt, 0)::int as prev_adm_cnt,
      adm.latest as prev_adm_latest_ts,
      coalesce(col.amt, 0.00)::numeric(12,2) as prev_col_amt,
      col.latest as prev_col_latest_ts
    from eligible_staff es
    left join lateral (
      select count(*) as cnt, max(e.created_at) as latest
      from public.enrollments e
      where e.admission_staff_id = es.staff_id
        and e.created_at >= v_prev_from
        and e.created_at <= v_prev_to
    ) adm on true
    left join lateral (
      select sum(pay.amount) as amt, max(pay.paid_at) as latest
      from public.payments pay
      where pay.received_by = es.staff_id
        and pay.status = 'valid'
        and pay.paid_at >= v_prev_from
        and pay.paid_at <= v_prev_to
    ) col on true
  ),
  ranked_current as (
    select
      es.staff_id,
      es.full_name,
      es.f_name,
      es.avatar_url,
      es.job_title,
      cs.adm_cnt,
      cs.col_amt,
      dense_rank() over (
        order by
          case
            when v_clean_metric = 'collections' then cs.col_amt
            else cs.adm_cnt::numeric
          end desc,
          case
            when v_clean_metric = 'collections' then cs.col_latest_ts
            else cs.adm_latest_ts
          end asc nulls last,
          es.full_name asc
      )::int as cur_rank
    from eligible_staff es
    join current_stats cs on cs.staff_id = es.staff_id
  ),
  ranked_prev as (
    select
      es.staff_id,
      ps.prev_adm_cnt,
      ps.prev_col_amt,
      dense_rank() over (
        order by
          case
            when v_clean_metric = 'collections' then ps.prev_col_amt
            else ps.prev_adm_cnt::numeric
          end desc,
          case
            when v_clean_metric = 'collections' then ps.prev_col_latest_ts
            else ps.prev_adm_latest_ts
          end asc nulls last,
          es.full_name asc
      )::int as old_rank
    from eligible_staff es
    join prev_stats ps on ps.staff_id = es.staff_id
  )
  select
    rc.staff_id as user_id,
    rc.full_name,
    rc.f_name as first_name,
    rc.avatar_url,
    rc.job_title,
    rc.adm_cnt as admissions_count,
    case
      when v_show_aed then rc.col_amt
      else null::numeric
    end as collections_amount,
    rc.cur_rank as rank,
    rp.old_rank as prev_rank,
    (rp.old_rank - rc.cur_rank) as rank_delta,
    case
      when v_clean_metric = 'collections' then
        case
          when v_show_aed then (rc.col_amt - rp.prev_col_amt)
          else null::numeric
        end
      else (rc.adm_cnt - rp.prev_adm_cnt)::numeric
    end as value_delta,
    (rc.staff_id = v_caller_id) as is_self
  from ranked_current rc
  join ranked_prev rp on rp.staff_id = rc.staff_id
  order by rc.cur_rank asc;
end;
$function$;
