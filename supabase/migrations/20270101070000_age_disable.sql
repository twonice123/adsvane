-- Goozio is for adults. The minimum age lives in ONE place here (min_age) and in lib/birth.ts MIN_AGE.
create or replace function public.min_age() returns integer language sql immutable as $$ select 18 $$;
grant execute on function public.min_age() to anon, authenticated;

-- Accounts turned off for breaking the rules (e.g. under the minimum age). Hidden from everyone
-- and locked out of the app, but NOT deleted, so an appeal to Help & support can restore it.
create table if not exists public.account_disabled (
  user_id uuid primary key references auth.users(id) on delete cascade,
  reason text not null check (reason in ('under_age')),
  disabled_at timestamptz not null default now(),
  restored_at timestamptz  -- set by support after an appeal; the account is on again
);
alter table public.account_disabled enable row level security;
create policy "See own disabled status" on public.account_disabled for select to authenticated
  using (user_id = (select auth.uid()) or public.is_support_admin());
revoke insert, update, delete on public.account_disabled from anon, authenticated;

-- Save your date of birth (once). Anyone under the minimum age is disabled right away.
-- Returns true when old enough. (Replaces set_my_birth_date, which is switched off.)
revoke all on function public.set_my_birth_date(date) from public, anon, authenticated;
create or replace function public.save_my_birth_date(p_date date)
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
declare cur date;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if p_date is null or p_date < date '1900-01-01' or p_date > current_date then
    raise exception 'Invalid date of birth';
  end if;
  select birth_date into cur from public.birthdates where user_id = uid;
  if cur is not null and cur <> p_date then raise exception 'Already set'; end if;
  if cur is null then insert into public.birthdates (user_id, birth_date) values (uid, p_date); end if;
  if p_date > (current_date - make_interval(years => public.min_age()))::date then
    insert into public.account_disabled (user_id, reason) values (uid, 'under_age')
      on conflict (user_id) do update set restored_at = null, disabled_at = now(), reason = excluded.reason;
    return false;
  end if;
  return true;
end $$;
revoke all on function public.save_my_birth_date(date) from public, anon;
grant execute on function public.save_my_birth_date(date) to authenticated;

-- Disabled accounts are hidden like paused ones (pages, posts, member page).
create or replace function public.is_paused(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.account_pauses where user_id = p_user)
      or exists (select 1 from public.account_disabled where user_id = p_user and restored_at is null);
$$;
create or replace function public.business_visible(p_business uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.businesses b
    where b.id = p_business
      and (b.owner_id = (select auth.uid()) or (
        not exists (select 1 from public.account_pauses p where p.user_id = b.owner_id)
        and not exists (select 1 from public.account_disabled d where d.user_id = b.owner_id and d.restored_at is null)
        and not public.copyright_blocked(b.owner_id)))
  );
$$;

-- Support staff: a member's date of birth and whether the account is disabled (for appeals).
create or replace function public.admin_age_status(p_user uuid)
returns table (birth_date date, disabled boolean, reason text)
language sql stable security definer set search_path = '' as $$
  select b.birth_date, d.user_id is not null and d.restored_at is null, d.reason
    from (select p_user as id) u
    left join public.birthdates b on b.user_id = u.id
    left join public.account_disabled d on d.user_id = u.id
   where public.is_support_admin();
$$;
revoke all on function public.admin_age_status(uuid) from public, anon;
grant execute on function public.admin_age_status(uuid) to authenticated;

-- Support staff: after an appeal, correct the date of birth (e.g. a typo) and turn the account back on.
-- The corrected date must still meet the minimum age.
create or replace function public.admin_restore_account(p_user uuid, p_date date)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_support_admin() then raise exception 'Not allowed'; end if;
  if p_date is null or p_date < date '1900-01-01' or p_date > (current_date - make_interval(years => public.min_age()))::date then
    raise exception 'Too young';
  end if;
  insert into public.birthdates (user_id, birth_date) values (p_user, p_date)
    on conflict (user_id) do update set birth_date = excluded.birth_date;
  update public.account_disabled set restored_at = now() where user_id = p_user;
end $$;
revoke all on function public.admin_restore_account(uuid, date) from public, anon;
grant execute on function public.admin_restore_account(uuid, date) to authenticated;
