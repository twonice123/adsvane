-- 2-step verification by email: a 6-digit code for each new login (and to turn it on).
-- Only a hash of the code is stored, per login session. The browser can't read this table;
-- everything goes through the functions below.
create table if not exists public.login_codes (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  purpose text not null default 'login' check (purpose in ('login','setup')),
  code_hash text not null,
  tries integer not null default 0,
  expires_at timestamptz not null,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
alter table public.login_codes enable row level security;

-- Start (or restart) a code for this login session. Returns false if asked again too soon.
create or replace function public.start_login_code(p_hash text, p_purpose text default 'login')
returns boolean language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
declare sid uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
declare last timestamptz;
begin
  if uid is null or sid is null then raise exception 'Please log in first.' using errcode = '28000'; end if;
  if p_purpose not in ('login','setup') or char_length(p_hash) <> 64 then raise exception 'Bad request'; end if;
  select created_at into last from public.login_codes where session_id = sid and verified_at is null;
  if last is not null and last > now() - interval '30 seconds' then return false; end if;
  insert into public.login_codes (session_id, user_id, purpose, code_hash, expires_at)
  values (sid, uid, p_purpose, p_hash, now() + interval '10 minutes')
  on conflict (session_id) do update set purpose = excluded.purpose, code_hash = excluded.code_hash, tries = 0,
    expires_at = excluded.expires_at, verified_at = null, created_at = now();
  return true;
end $$;
revoke all on function public.start_login_code(text, text) from public, anon;
grant execute on function public.start_login_code(text, text) to authenticated;

-- Check a code: 'ok', 'wrong', 'expired' or 'locked' (5 wrong tries).
create or replace function public.check_login_code(p_hash text)
returns text language plpgsql security definer set search_path = '' as $$
declare sid uuid := nullif(auth.jwt() ->> 'session_id', '')::uuid;
declare r public.login_codes;
begin
  select * into r from public.login_codes where session_id = sid and user_id = auth.uid() for update;
  if r.session_id is null or r.verified_at is not null then return 'expired'; end if;
  if r.expires_at < now() then return 'expired'; end if;
  if r.tries >= 5 then return 'locked'; end if;
  if r.code_hash <> p_hash then
    update public.login_codes set tries = tries + 1 where session_id = sid;
    return case when r.tries + 1 >= 5 then 'locked' else 'wrong' end;
  end if;
  update public.login_codes set verified_at = now() where session_id = sid;
  if r.purpose = 'setup' then
    insert into public.security_settings (user_id, email_2step) values (auth.uid(), true)
      on conflict (user_id) do update set email_2step = true, updated_at = now();
    insert into public.security_events (user_id, kind) values (auth.uid(), 'email2step_on');
  end if;
  return 'ok';
end $$;
revoke all on function public.check_login_code(text) from public, anon;
grant execute on function public.check_login_code(text) to authenticated;

-- Is this login still waiting for its email code?
create or replace function public.login_code_pending()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.login_codes
                  where session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
                    and user_id = auth.uid() and purpose = 'login' and verified_at is null);
$$;
revoke all on function public.login_code_pending() from public, anon;
grant execute on function public.login_code_pending() to authenticated;
