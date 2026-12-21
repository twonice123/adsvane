-- Sign in with phone number + password. Each phone number belongs to one account.
create unique index if not exists security_settings_phone_unique on public.security_settings (phone) where phone is not null;

create table if not exists public.phone_login_attempts (
  id bigint generated always as identity primary key,
  phone text not null,
  at timestamptz not null default now()
);
create index if not exists phone_login_attempts_phone on public.phone_login_attempts (phone, at desc);
alter table public.phone_login_attempts enable row level security;

-- Returns the account email for this phone, only when the password is right
-- (so it never reveals who owns a number). 10 tries per number per hour.
create or replace function public.login_email_for_phone(p_phone text, p_password text)
returns text language plpgsql security definer set search_path = '' as $$
declare e text;
begin
  if p_phone !~ '^\+[0-9]{7,15}$' or coalesce(p_password, '') = '' then return null; end if;
  if (select count(*) from public.phone_login_attempts where phone = p_phone and at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many attempts. Try again later.';
  end if;
  insert into public.phone_login_attempts (phone) values (p_phone);
  select u.email into e
    from public.security_settings s join auth.users u on u.id = s.user_id
   where s.phone = p_phone and u.encrypted_password is not null and u.encrypted_password <> ''
     and u.encrypted_password = extensions.crypt(p_password, u.encrypted_password)
     and (u.banned_until is null or u.banned_until < now());
  return e;
end $$;
revoke all on function public.login_email_for_phone(text, text) from public;
grant execute on function public.login_email_for_phone(text, text) to anon, authenticated;
