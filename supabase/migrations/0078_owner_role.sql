-- 0078: Make the `owner` role work everywhere it should.
--
-- is_super_admin() / is_admin_or_above() already include 'owner', but two
-- functions still compared roles to 'super_admin' only, so an owner could not
-- manage staff or change anyone's role. Rules after this migration:
--   * owner       : may manage everyone, and is the only role that may grant,
--                   change or remove the Owner role.
--   * super_admin : as before, but cannot manage an owner (role, deactivation).
--   * The last active owner/super_admin can't be demoted or deactivated, so the
--     company can never be locked out of administration.
-- Migrations / service-role writes (auth.uid() is null) still bypass the trigger.

create or replace function public.can_manage_user(p_target uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := (select auth.uid());
  v_caller_role text;
  v_target_role text;
begin
  if v_uid is null then
    return false;
  end if;

  select role::text into v_caller_role
  from public.profiles where id = v_uid and is_active = true;

  select role::text into v_target_role
  from public.profiles where id = p_target;

  if v_caller_role = 'owner' then
    return true;
  elsif v_caller_role = 'super_admin' then
    if v_target_role = 'owner' then
      return false;
    end if;
    if p_target = v_uid then
      -- A super admin may manage their own profile only while another
      -- top-level account exists (prevents self-lockout).
      return exists (
        select 1 from public.profiles
        where role in ('super_admin', 'owner') and is_active = true and id <> p_target
      );
    end if;
    return true;
  elsif v_caller_role = 'admin' then
    if v_target_role <> 'staff' then
      return false;
    end if;
    return p_target in (select * from public.visible_user_ids());
  end if;
  return false;
end;
$$;

create or replace function public.trg_validate_role_assignment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_caller_id uuid := (select auth.uid());
  v_caller_role text;
  v_top_level_left int;
begin
  -- Bypass when there is no auth context (migrations / service role).
  if v_caller_id is null then
    return new;
  end if;

  select role::text into v_caller_role
  from public.profiles where id = v_caller_id and is_active = true;

  if tg_op = 'INSERT' then
    if v_caller_role = 'owner' then
      return new;
    elsif v_caller_role = 'super_admin' then
      if new.role::text = 'owner' then
        raise exception 'Only the owner can assign the Owner role.';
      end if;
      return new;
    elsif v_caller_role = 'admin' then
      if new.role::text <> 'staff' then
        raise exception 'Admins can only create staff members.';
      end if;
      if new.reports_to is not null and not (new.reports_to in (select * from public.visible_user_ids())) then
        raise exception 'Reports-to manager must be within the admin scope.';
      end if;
      return new;
    else
      raise exception 'Only Super Admins and Admins can create staff profiles.';
    end if;
  end if;

  -- UPDATE
  if new.id = v_caller_id and new.role::text <> old.role::text then
    raise exception 'You cannot change your own role.';
  end if;

  if new.role::text <> old.role::text then
    if (new.role::text = 'owner' or old.role::text = 'owner') and v_caller_role <> 'owner' then
      raise exception 'Only the owner can change the Owner role.';
    end if;
    if new.role::text in ('super_admin', 'admin') and v_caller_role not in ('super_admin', 'owner') then
      raise exception 'Only Super Admins can assign the % role.', new.role::text;
    end if;
    if v_caller_role = 'admin' and new.role::text <> 'staff' then
      raise exception 'Admins can only assign the Staff role.';
    end if;
    if old.role::text in ('super_admin', 'owner') and new.role::text not in ('super_admin', 'owner') then
      select count(*) into v_top_level_left
      from public.profiles
      where role in ('super_admin', 'owner') and is_active = true and id <> new.id;
      if v_top_level_left < 1 then
        raise exception 'Cannot demote the last active Owner or Super Admin.';
      end if;
    end if;
  end if;

  if old.is_active and not new.is_active and old.role::text in ('super_admin', 'owner') then
    if old.role::text = 'owner' and v_caller_role <> 'owner' then
      raise exception 'Only the owner can deactivate the Owner.';
    end if;
    select count(*) into v_top_level_left
    from public.profiles
    where role in ('super_admin', 'owner') and is_active = true and id <> new.id;
    if v_top_level_left < 1 then
      raise exception 'Cannot deactivate the last active Owner or Super Admin.';
    end if;
  end if;

  if new.admin_scope is distinct from old.admin_scope and v_caller_role not in ('super_admin', 'owner') then
    raise exception 'Only Super Admins can set admin scope.';
  end if;

  if new.is_support is distinct from old.is_support and v_caller_role not in ('super_admin', 'owner') then
    raise exception 'Only Super Admins can configure support accounts.';
  end if;

  if v_caller_role = 'admin' and new.reports_to is distinct from old.reports_to then
    if new.reports_to is not null and not (new.reports_to in (select * from public.visible_user_ids())) then
      raise exception 'Reports-to manager must be within your team scope.';
    end if;
  end if;

  return new;
end;
$$;
