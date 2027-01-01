-- Date of birth: chosen when creating an account, private to the member.
-- Members can read their own, but only set it once (through set_my_birth_date),
-- so nobody can change their age later; corrections go through Help & support.
create table if not exists public.birthdates (
  user_id uuid primary key references auth.users(id) on delete cascade,
  birth_date date not null,
  created_at timestamptz not null default now()
);
alter table public.birthdates enable row level security;
create policy "Read own date of birth" on public.birthdates for select to authenticated
  using (user_id = (select auth.uid()));
revoke insert, update, delete on public.birthdates from anon, authenticated;

-- Save your date of birth (once). You must be at least 13.
create or replace function public.set_my_birth_date(p_date date)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
declare cur date;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  if p_date is null or p_date < date '1900-01-01' or p_date > current_date then
    raise exception 'Invalid date of birth';
  end if;
  if p_date > (current_date - interval '13 years')::date then
    raise exception 'Too young';
  end if;
  select birth_date into cur from public.birthdates where user_id = uid;
  if cur is not null then
    if cur = p_date then return; end if;
    raise exception 'Already set';
  end if;
  insert into public.birthdates (user_id, birth_date) values (uid, p_date);
end $$;
revoke all on function public.set_my_birth_date(date) from public, anon;
grant execute on function public.set_my_birth_date(date) to authenticated;
