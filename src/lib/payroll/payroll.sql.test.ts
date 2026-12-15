/**
 * Payroll calculation tests. These run the REAL migration
 * (supabase/migrations/0071_payroll.sql) inside PGlite (Postgres in WASM) on top
 * of a minimal stub of the tables it reads, so the SQL itself is under test —
 * not a TypeScript copy of it.
 */
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'

const OWNER = '00000000-0000-0000-0000-000000000001'
const ADMIN = '00000000-0000-0000-0000-000000000002'
const STAFF = '00000000-0000-0000-0000-000000000003'
const OTHER = '00000000-0000-0000-0000-000000000004'
const JOINER = '00000000-0000-0000-0000-000000000005'

const STUB_SCHEMA = `
create role authenticated;
create role anon;
create schema auth;
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('test.uid', true), '')::uuid $$;

create type public.app_role as enum ('owner', 'staff', 'super_admin', 'admin');
create type public.payment_status as enum ('valid', 'void');
create type public.enrollment_status as enum ('active', 'completed', 'cancelled');

create table public.profiles (
  id uuid primary key, role public.app_role not null, is_active boolean not null default true,
  joining_date date, full_name text
);
create table public.company_settings (
  singleton boolean primary key default true,
  attendance_default_weekly_off integer[] not null default '{0}'
);
create table public.staff_attendance_settings (
  user_id uuid primary key, office_id uuid, weekly_off integer[] not null default '{0}',
  attendance_required boolean not null default true
);
create table public.holidays (
  id uuid primary key default gen_random_uuid(), date date not null, name text,
  office_id uuid, half_day boolean not null default false
);
create table public.attendance_days (
  user_id uuid not null, date date not null, status text not null, unique (user_id, date)
);
create table public.leave_requests (
  user_id uuid not null, type text not null, from_date date not null, to_date date not null,
  half_day boolean not null default false, status text not null
);
create table public.enrollments (
  id uuid primary key default gen_random_uuid(), admission_staff_id uuid not null,
  status public.enrollment_status not null default 'active', created_at timestamptz not null
);
create table public.payments (
  id uuid primary key default gen_random_uuid(), receipt_no text not null, received_by uuid not null,
  amount numeric(12,2) not null, vat_amount numeric(12,2) not null default 0,
  status public.payment_status not null default 'valid', paid_at timestamptz not null,
  recorded_at timestamptz not null default now(), voided_at timestamptz
);

create function public.is_super_admin() returns boolean language sql stable security definer as
  $$ select exists (select 1 from public.profiles where id = auth.uid() and is_active and role in ('super_admin','owner')) $$;
create function public.is_admin_or_above() returns boolean language sql stable security definer as
  $$ select exists (select 1 from public.profiles where id = auth.uid() and is_active and role in ('super_admin','owner','admin')) $$;
create function public.visible_user_ids() returns table(user_id uuid) language sql stable security definer as
  $$ select id from public.profiles where role = 'staff' $$;

grant usage on schema public, auth to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant execute on functions to authenticated, anon;
`

let db: PGlite

async function as(uid: string | null) {
  await db.query(`select set_config('test.uid', $1, false)`, [uid ?? ''])
}

/** Runs a statement as an `authenticated` app user (RLS applies). */
async function asUser<T>(uid: string, sql: string, params: unknown[] = []) {
  await as(uid)
  await db.exec('set role authenticated')
  try {
    return await db.query<T>(sql, params)
  } finally {
    await db.exec('reset role')
  }
}

async function fillPresent(user: string, from: string, to: string) {
  await db.query(
    `insert into attendance_days (user_id, date, status)
     select $1, d::date, 'present' from generate_series($2::date, $3::date, interval '1 day') d
     where extract(dow from d) <> 0
     on conflict (user_id, date) do nothing`,
    [user, from, to]
  )
}

async function setDay(user: string, date: string, status: string) {
  await db.query(
    `insert into attendance_days (user_id, date, status) values ($1, $2, $3)
     on conflict (user_id, date) do update set status = excluded.status`,
    [user, date, status]
  )
}

async function line(month: string, user: string) {
  const res = await db.query<Record<string, unknown>>(
    `select pl.* from payroll_lines pl join payroll_runs r on r.id = pl.run_id
     where r.period_month = $1 and pl.user_id = $2`,
    [month, user]
  )
  return res.rows[0]
}

async function expectError(p: Promise<unknown>, match: RegExp) {
  await expect(p).rejects.toThrow(match)
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(STUB_SCHEMA)
  const migration = readFileSync(
    path.resolve(__dirname, '../../../supabase/migrations/0071_payroll.sql'),
    'utf8'
  )
  await db.exec(migration)

  await db.exec(`
    insert into company_settings default values;
    insert into profiles (id, role, full_name) values
      ('${OWNER}', 'super_admin', 'Owner'),
      ('${ADMIN}', 'admin', 'Admin'),
      ('${STAFF}', 'staff', 'Sara Staff'),
      ('${OTHER}', 'staff', 'Omar Other');
    insert into profiles (id, role, full_name, joining_date) values
      ('${JOINER}', 'staff', 'Jo Joiner', '2025-03-17');
    insert into staff_attendance_settings (user_id) values
      ('${STAFF}'), ('${OTHER}'), ('${JOINER}');
    insert into staff_attendance_settings (user_id, attendance_required) values ('${OWNER}', false);
  `)
}, 60_000)

describe('pure calculation functions', () => {
  const commission = async (rules: unknown[], coll: string, adm: number) => {
    const res = await db.query<{ r: { total: string | number } }>(
      `select public.payroll_commission_from_rules($1::jsonb, $2::numeric, $3) as r`,
      [JSON.stringify(rules), coll, adm]
    )
    return Number(res.rows[0].r.total).toFixed(2)
  }

  it('collections, % above target only', async () => {
    const rule = { basis: 'collections', mode: 'above_target', target: 50000, rate_percent: 5 }
    expect(await commission([rule], '70000', 0)).toBe('1000.00')
    expect(await commission([rule], '40000', 0)).toBe('0.00')
  })

  it('collections, % of whole once target hit (inclusive at target)', async () => {
    const rule = { basis: 'collections', mode: 'whole_once_target_hit', target: 50000, rate_percent: 5 }
    expect(await commission([rule], '70000', 0)).toBe('3500.00')
    expect(await commission([rule], '50000', 0)).toBe('2500.00')
    expect(await commission([rule], '49999.99', 0)).toBe('0.00')
  })

  it('admissions, AED per sale above N and whole once N hit', async () => {
    const above = { basis: 'admissions', mode: 'above_target', target: 3, amount_per_sale: 250 }
    const whole = { basis: 'admissions', mode: 'whole_once_target_hit', target: 3, amount_per_sale: 250 }
    expect(await commission([above], '0', 5)).toBe('500.00')
    expect(await commission([whole], '0', 5)).toBe('1250.00')
    expect(await commission([whole], '0', 2)).toBe('0.00')
  })

  it('rounds each rule to fils and sums rules', async () => {
    const pct = { basis: 'collections', mode: 'above_target', target: 0, rate_percent: 2.5 }
    expect(await commission([pct], '12345.67', 0)).toBe('308.64')
    const sale = { basis: 'admissions', mode: 'above_target', target: 0, amount_per_sale: 100 }
    expect(await commission([pct, sale], '12345.67', 2)).toBe('508.64')
    expect(await commission([], '99999', 9)).toBe('0.00')
  })

  it('attendance deduction per working day, capped at base', async () => {
    const ded = async (base: string, wd: number, days: string) =>
      (
        await db.query<{ v: string }>(
          `select public.payroll_attendance_deduction($1::numeric, $2, $3::numeric)::text as v`,
          [base, wd, days]
        )
      ).rows[0].v
    expect(await ded('10000', 26, '1.5')).toBe('576.92')
    expect(await ded('10000', 26, '30')).toBe('10000.00')
    expect(await ded('10000', 0, '3')).toBe('0.00')
  })

  it('every N lates = half day', async () => {
    const late = async (n: number, rule: number) =>
      (
        await db.query<{ v: string }>(`select public.payroll_late_deduction_days($1, $2)::text as v`, [
          n,
          rule,
        ])
      ).rows[0].v
    expect(await late(7, 3)).toBe('1.00')
    expect(await late(2, 3)).toBe('0.00')
    expect(await late(9, 0)).toBe('0.00')
  })
})

describe('payroll run end to end (March → May 2025, Dubai time)', () => {
  beforeAll(async () => {
    await as(OWNER)
    await db.exec(`
      select public.payroll_upsert_salary('${STAFF}', 13000, null, true, null);
      select public.payroll_upsert_salary('${OTHER}', 8000, null, true, null);
      select public.payroll_upsert_salary('${JOINER}', 9000, null, true, null);
      select public.payroll_create_commission_rule('${STAFF}', 'Collections 10% over 20k',
        'collections', 'above_target', 20000, 10, null, '2025-01-01', null);
      select public.payroll_create_commission_rule('${STAFF}', 'AED 500/admission at 2+',
        'admissions', 'whole_once_target_hit', 2, null, 500, '2025-01-01', null);
      insert into holidays (date, name) values ('2025-03-12', 'Test holiday');
    `)

    for (const u of [STAFF, OTHER]) await fillPresent(u, '2025-03-01', '2025-05-31')
    await fillPresent(JOINER, '2025-03-17', '2025-05-31')
    await setDay(STAFF, '2025-03-03', 'absent')
    await setDay(STAFF, '2025-03-04', 'half_day')
    for (const d of ['2025-03-05', '2025-03-06', '2025-03-07']) await setDay(STAFF, d, 'late')
    await setDay(STAFF, '2025-03-10', 'on_leave')
    await setDay(STAFF, '2025-03-11', 'on_leave')
    await setDay(STAFF, '2025-03-12', 'holiday')
    await db.exec(`
      insert into leave_requests (user_id, type, from_date, to_date, status) values
        ('${STAFF}', 'annual', '2025-03-10', '2025-03-10', 'approved'),
        ('${STAFF}', 'unpaid', '2025-03-11', '2025-03-11', 'approved');
      insert into payments (receipt_no, received_by, amount, vat_amount, paid_at, recorded_at) values
        ('R-1', '${STAFF}', 30000, 1428.57, '2025-03-15T08:00:00Z', '2025-03-15T08:00:00Z'),
        ('R-2', '${STAFF}', 10000, 0, '2025-02-28T21:00:00Z', '2025-02-28T21:00:00Z'),
        ('R-3', '${STAFF}', 50000, 0, '2025-03-31T20:30:00Z', '2025-03-31T20:30:00Z'),
        ('R-4', '${STAFF}', 99999, 0, '2025-03-20T08:00:00Z', '2025-03-20T08:00:00Z');
      update payments set status = 'void', voided_at = '2025-03-21T00:00:00Z' where receipt_no = 'R-4';
      insert into enrollments (admission_staff_id, status, created_at) values
        ('${STAFF}', 'active', '2025-03-02T10:00:00Z'),
        ('${STAFF}', 'completed', '2025-03-20T10:00:00Z'),
        ('${STAFF}', 'cancelled', '2025-03-21T10:00:00Z');
    `)
  }, 60_000)

  it('computes base, attendance deduction and commission for March', async () => {
    await as(OWNER)
    await db.query(`select public.generate_payroll_run('2025-03-01')`)
    const l = await line('2025-03-01', STAFF)

    // 31 days − 5 Sundays − 1 holiday = 25 working days
    expect(l.working_days).toBe(25)
    // absent 1 + half day 0.5 + unpaid leave 1 + 3 lates→0.5 = 3; paid leave = 0
    expect(String(l.deduction_days)).toBe('3.00')
    expect(l.late_days).toBe(3)
    expect(l.unresolved_days).toBe(0)
    expect(Number(l.attendance_deduction).toFixed(2)).toBe('1560.00') // 13000 × 3 / 25
    // Net of VAT: (30000 − 1428.57) + 10000 (paid 1 Mar 01:00 Dubai). R-3 is April in Dubai, R-4 void.
    expect(Number(l.collections_net).toFixed(2)).toBe('38571.43')
    expect(l.admissions_count).toBe(2) // cancelled excluded
    // 10% × 18571.43 = 1857.14, plus 2 admissions × 500 = 1000
    expect(Number(l.commission).toFixed(2)).toBe('2857.14')
    expect(Number(l.net_pay).toFixed(2)).toBe('14297.14')
  })

  it('pro-rates a mid-month joiner without blocking on pre-joining days', async () => {
    const l = await line('2025-03-01', JOINER)
    expect(l.not_employed_days).toBe(12) // working days 1–16 Mar, excluding Sundays and the holiday
    expect(l.unresolved_days).toBe(0)
    expect(Number(l.attendance_deduction).toFixed(2)).toBe('4320.00') // 9000 × 12 / 25
  })

  it('enforces roles', async () => {
    await expectError(
      asUser(STAFF, `select public.generate_payroll_run('2025-03-01')`),
      /Permission denied/
    )
    await expectError(
      asUser(STAFF, `select public.payroll_collections_net($1, '2025-03-01')`, [OTHER]),
      /permission denied/i
    )
    await expectError(
      asUser(ADMIN, `select public.payroll_upsert_salary($1, 1, null, true, null)`, [STAFF]),
      /Only the owner/
    )
    const run = await db.query<{ id: string }>(`select id from payroll_runs where period_month = '2025-03-01'`)
    await expectError(
      asUser(ADMIN, `select public.finalise_payroll_run($1)`, [run.rows[0].id]),
      /Only the owner/
    )
    // Admin can see in-scope staff draft lines, staff cannot see drafts at all
    const adminView = await asUser<{ n: number }>(ADMIN, `select count(*)::int as n from payroll_lines`)
    expect(adminView.rows[0].n).toBe(3)
    const staffDraft = await asUser<{ n: number }>(STAFF, `select count(*)::int as n from payroll_lines`)
    expect(staffDraft.rows[0].n).toBe(0)
    await expectError(
      asUser(STAFF, `update payroll_lines set net_pay = 1`),
      /permission denied/i
    )
  })

  it('finalises March, then staff see only their own finalised line', async () => {
    await as(OWNER)
    const run = await db.query<{ id: string }>(`select id from payroll_runs where period_month = '2025-03-01'`)
    await db.query(`select public.finalise_payroll_run($1)`, [run.rows[0].id])

    const own = await asUser<{ user_id: string }>(STAFF, `select user_id from payroll_lines`)
    expect(own.rows.map((r) => r.user_id)).toEqual([STAFF])
    const rules = await asUser<{ n: number }>(STAFF, `select count(*)::int as n from staff_commission_rules`)
    expect(rules.rows[0].n).toBe(0)
  })

  it('makes finalised lines immutable and undeletable', async () => {
    await as(OWNER)
    await expectError(
      db.query(`update payroll_lines set net_pay = 0 where user_id = $1`, [STAFF]),
      /finalised/
    )
    await expectError(db.query(`delete from payroll_lines where user_id = $1`, [STAFF]), /cannot be deleted/)
    await expectError(db.query(`select public.generate_payroll_run('2025-03-01')`), /already finalised/)
  })

  it('claws back commission for a receipt voided after finalising, exactly once', async () => {
    await as(OWNER)
    await db.exec(`update payments set status = 'void', voided_at = now() where receipt_no = 'R-2'`)

    await db.query(`select public.generate_payroll_run('2025-04-01')`)
    const april = await line('2025-04-01', STAFF)
    // March recomputed: 10% × (28571.43 − 20000) = 857.14 + 1000 = 1857.14 → −1000.00
    expect(Number(april.adjustments_total).toFixed(2)).toBe('-1000.00')
    const adj = (april.adjustments as Array<Record<string, unknown>>)[0]
    expect(adj.source_month).toBe('2025-03-01')
    expect(adj.voided_receipts).toEqual(['R-2'])
    // April: R-3 (50000, 1 Apr Dubai) → 10% × 30000 = 3000; 0 admissions
    expect(Number(april.commission).toFixed(2)).toBe('3000.00')
    expect(Number(april.net_pay).toFixed(2)).toBe('15000.00') // 13000 + 3000 − 1000

    const aprilRun = await db.query<{ id: string }>(`select id from payroll_runs where period_month = '2025-04-01'`)
    await db.query(`select public.finalise_payroll_run($1)`, [aprilRun.rows[0].id])

    await db.query(`select public.generate_payroll_run('2025-05-01')`)
    const may = await line('2025-05-01', STAFF)
    expect(Number(may.adjustments_total).toFixed(2)).toBe('0.00')
  })

  it('pays commission on a receipt back-dated into a finalised month', async () => {
    await as(OWNER)
    await db.exec(`
      insert into payments (receipt_no, received_by, amount, paid_at, recorded_at)
      values ('R-5', '${STAFF}', 2000, '2025-04-10T08:00:00Z', now())
    `)
    await db.query(`select public.generate_payroll_run('2025-05-01')`)
    const may = await line('2025-05-01', STAFF)
    expect(Number(may.adjustments_total).toFixed(2)).toBe('200.00')
    const adj = (may.adjustments as Array<Record<string, unknown>>)[0]
    expect(adj.backdated_receipts).toEqual(['R-5'])
  })

  it('blocks finalising on unresolved attendance until the owner overrides', async () => {
    await as(OWNER)
    await db.query(`delete from attendance_days where user_id = $1 and date = '2025-05-14'`, [OTHER])
    await db.query(`select public.generate_payroll_run('2025-05-01')`)
    const other = await line('2025-05-01', OTHER)
    expect(other.unresolved_days).toBe(1)

    const run = await db.query<{ id: string }>(`select id from payroll_runs where period_month = '2025-05-01'`)
    await expectError(db.query(`select public.finalise_payroll_run($1)`, [run.rows[0].id]), /unresolved/)

    await expectError(
      db.query(`select public.payroll_set_override($1, true, '')`, [other.id]),
      /reason is required/
    )
    await db.query(`select public.payroll_set_override($1, true, 'Was at a client visit')`, [other.id])
    await db.query(`select public.finalise_payroll_run($1)`, [run.rows[0].id])
    const final = await line('2025-05-01', OTHER)
    expect(final.override_unresolved).toBe(true)
    expect(Number(final.net_pay).toFixed(2)).toBe('8000.00')
  })
})
