-- 0070_live_sales_feed.sql
-- Live team sales feed ("kill feed" style): every active user sees, in real time,
-- which teammate just closed an admission or collected an instalment.
--
-- Privacy / security design:
--   * Data comes ONLY from get_sales_feed() (security definer). It never returns the
--     candidate's name, mobile or receipt number — just staff name, event type and
--     university / course.
--   * AED amounts follow the owner's existing company_settings.show_aed_to_staff switch
--     (same rule as the leaderboard): staff get NULL unless it is on; admin/owner always see it.
--   * Realtime: `payments` is NOT published (its rows carry fees and candidate ids).
--     A trigger writes a content-free row to sales_feed_pings, which IS published;
--     clients refetch through the RPC when a ping arrives. Voids ping too, so a
--     cancelled sale disappears from every screen.
--   * Only valid payments appear (status = 'valid').

-- 1. Ping table (no sensitive columns)
create table if not exists public.sales_feed_pings (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now()
);

alter table public.sales_feed_pings enable row level security;

drop policy if exists "sales_feed_pings_select_active" on public.sales_feed_pings;
create policy "sales_feed_pings_select_active" on public.sales_feed_pings
  for select to authenticated
  using (public.is_active_user());
-- No insert/update/delete policies: only the security-definer trigger writes.

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sales_feed_pings'
  ) then
    alter publication supabase_realtime add table public.sales_feed_pings;
  end if;
end $$;

-- 2. Trigger: ping on new payment and on void
create or replace function public.ping_sales_feed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.status = 'valid' then
    insert into public.sales_feed_pings default values;
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    insert into public.sales_feed_pings default values;
  end if;

  -- Keep the ping table tiny; it is only a signal.
  delete from public.sales_feed_pings where created_at < now() - interval '1 day';
  return new;
end;
$$;

revoke all on function public.ping_sales_feed() from public, anon, authenticated;

drop trigger if exists trg_ping_sales_feed on public.payments;
create trigger trg_ping_sales_feed
  after insert or update of status on public.payments
  for each row
  execute function public.ping_sales_feed();

-- Feed orders by recorded_at (when it was entered, i.e. "live"), not the business paid_at.
create index if not exists idx_payments_valid_recorded_at
  on public.payments (recorded_at desc)
  where status = 'valid';

-- 3. Feed RPC
create or replace function public.get_sales_feed(p_limit int default 20)
returns table (
  id uuid,
  kind text,
  staff_id uuid,
  staff_name text,
  university_name text,
  course_name text,
  amount numeric,
  happened_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_caller_id uuid := auth.uid();
  v_role text;
  v_show_aed boolean := false;
begin
  if v_caller_id is null or not public.is_active_user() then
    raise exception 'Unauthorized';
  end if;

  select role::text into v_role from public.profiles where profiles.id = v_caller_id;
  select coalesce(cs.show_aed_to_staff, false) into v_show_aed from public.company_settings cs limit 1;

  return query
  select
    p.id,
    p.purpose::text as kind,
    p.received_by as staff_id,
    coalesce(pr.full_name, 'A teammate') as staff_name,
    u.name as university_name,
    c.name as course_name,
    case
      when v_role in ('super_admin', 'owner', 'admin') or v_show_aed then p.amount
      else null::numeric
    end as amount,
    p.recorded_at as happened_at
  from public.payments p
  join public.enrollments e on e.id = p.enrollment_id
  left join public.universities u on u.id = e.university_id
  left join public.courses c on c.id = e.course_id
  left join public.profiles pr on pr.id = p.received_by
  where p.status = 'valid'
    and p.recorded_at > now() - interval '7 days'
  order by p.recorded_at desc
  limit least(greatest(coalesce(p_limit, 20), 1), 50);
end;
$$;

revoke all on function public.get_sales_feed(int) from public, anon;
grant execute on function public.get_sales_feed(int) to authenticated;
