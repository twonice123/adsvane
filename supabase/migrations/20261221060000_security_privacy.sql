-- Settings > Security and privacy: 2-step by email, phone number, who can see your
-- content, logged-in devices (with Remove), security activity, trusted family and
-- friends, and shared access (let someone help run your business page without your password).

-- One row per member.
create table if not exists public.security_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email_2step boolean not null default false,
  phone text,
  phone_updated_at timestamptz,
  allow_minors boolean not null default false,
  updated_at timestamptz not null default now()
);
alter table public.security_settings enable row level security;
create policy "Own security settings" on public.security_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Security activity (password changed, 2-step turned on, device removed ...).
create table if not exists public.security_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('password','email','2step_on','2step_off','email2step_on','email2step_off','device_removed','devices_removed','phone','access_given','access_removed','trusted_added','trusted_removed')),
  detail text check (char_length(detail) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists security_events_user on public.security_events (user_id, created_at desc);
alter table public.security_events enable row level security;
create policy "Read own security events" on public.security_events for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own security events" on public.security_events for insert to authenticated with check (user_id = (select auth.uid()));

-- Devices that were removed: their sign-in stops working right away.
create table if not exists public.revoked_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  revoked_at timestamptz not null default now()
);
alter table public.revoked_sessions enable row level security;
create policy "Read own revoked sessions" on public.revoked_sessions for select to authenticated using (user_id = (select auth.uid()));

-- Your logged-in devices.
create or replace function public.my_devices()
returns table (id uuid, user_agent text, created_at timestamptz, last_active timestamptz, method text, current boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.user_agent, s.created_at, coalesce(s.refreshed_at, s.updated_at, s.created_at),
         (select string_agg(distinct m.authentication_method, ',') from auth.mfa_amr_claims m where m.session_id = s.id),
         s.id::text = coalesce(auth.jwt() ->> 'session_id', '')
    from auth.sessions s
   where s.user_id = auth.uid()
     and (s.not_after is null or s.not_after > now())
     and not exists (select 1 from public.revoked_sessions r where r.session_id = s.id)
   order by 6 desc, 4 desc nulls last;
$$;
revoke all on function public.my_devices() from public, anon;
grant execute on function public.my_devices() to authenticated;

-- Remove one device (p_id), or every device except this one (p_id null).
create or replace function public.remove_my_devices(p_id uuid default null)
returns integer language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
declare cur text := coalesce(auth.jwt() ->> 'session_id', '');
declare n integer;
begin
  if uid is null then raise exception 'Please log in first.' using errcode = '28000'; end if;
  with gone as (
    update auth.sessions s set not_after = now()
     where s.user_id = uid and s.id::text <> cur and (p_id is null or s.id = p_id)
       and (s.not_after is null or s.not_after > now())
    returning s.id
  ), saved as (
    insert into public.revoked_sessions (session_id, user_id) select id, uid from gone on conflict do nothing returning 1
  ) select count(*) into n from gone;
  if n > 0 then
    insert into public.security_events (user_id, kind) values (uid, case when p_id is null then 'devices_removed' else 'device_removed' end);
  end if;
  return n;
end $$;
revoke all on function public.remove_my_devices(uuid) from public, anon;
grant execute on function public.remove_my_devices(uuid) to authenticated;

-- Trusted family and close friends who can vouch for you if you're ever locked out.
create table if not exists public.trusted_contacts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  contact_email text not null check (contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(contact_email) <= 200),
  contact_name text check (char_length(contact_name) <= 60),
  relation text not null check (relation in ('family','close_friend')),
  created_at timestamptz not null default now(),
  unique (owner_id, contact_email)
);
alter table public.trusted_contacts enable row level security;
create policy "Own trusted contacts" on public.trusted_contacts for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
-- Support staff can see them when helping someone get back in.
create policy "Support sees trusted contacts" on public.trusted_contacts for select to authenticated
  using (exists (select 1 from public.support_admins a where a.user_id = (select auth.uid())));

-- People who picked you as a trusted contact.
create or replace function public.people_who_trust_me()
returns table (name text, relation text, since timestamptz)
language sql stable security definer set search_path = '' as $$
  select coalesce(nullif(u.raw_user_meta_data ->> 'preferred_name', ''), nullif(c.first_name, ''), 'A Goozio member'), t.relation, t.created_at
    from public.trusted_contacts t
    join auth.users u on u.id = t.owner_id
    left join public.customers c on c.user_id = t.owner_id
   where lower(t.contact_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
     and u.banned_until is null
   order by t.created_at desc;
$$;
revoke all on function public.people_who_trust_me() from public, anon;
grant execute on function public.people_who_trust_me() to authenticated;

-- Shared access: the owner invites someone by email; they open the link and accept.
create table if not exists public.account_access (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  invitee_email text not null check (invitee_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(invitee_email) <= 200),
  role text not null check (role in ('full','posts','ads','view')),
  token uuid not null unique default gen_random_uuid(),
  member_id uuid references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','active','revoked')),
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
create index if not exists account_access_member on public.account_access (member_id) where status = 'active';
alter table public.account_access enable row level security;
create policy "Owners manage shared access" on public.account_access for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
create policy "Helpers see their access" on public.account_access for select to authenticated
  using (member_id = (select auth.uid()));

-- Can the signed-in person manage this business? need: full, posts, ads or view.
create or replace function public.can_manage(p_business uuid, p_need text default 'view')
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.businesses b where b.id = p_business and b.owner_id = auth.uid())
      or exists (select 1 from public.account_access a
                  where a.business_id = p_business and a.member_id = auth.uid() and a.status = 'active'
                    and (a.role = 'full' or a.role = p_need or p_need = 'view'));
$$;
revoke all on function public.can_manage(uuid, text) from public, anon;
grant execute on function public.can_manage(uuid, text) to authenticated;

-- Same, for a storage folder name (folders are business ids).
create or replace function public.can_manage_folder(p_folder text, p_need text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
begin
  if p_folder is null or p_folder !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return false; end if;
  return public.can_manage(p_folder::uuid, p_need);
end $$;
revoke all on function public.can_manage_folder(text, text) from public, anon;
grant execute on function public.can_manage_folder(text, text) to authenticated;

-- What an invite link shows before accepting.
create or replace function public.access_invite(p_token uuid)
returns table (business_id uuid, business_name text, role text, invitee_email text, status text, expired boolean, for_me boolean)
language sql stable security definer set search_path = '' as $$
  select a.business_id, b.name, a.role, a.invitee_email, a.status,
         a.status = 'pending' and a.created_at < now() - interval '7 days',
         lower(a.invitee_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
    from public.account_access a join public.businesses b on b.id = a.business_id
   where a.token = p_token;
$$;
revoke all on function public.access_invite(uuid) from public, anon;
grant execute on function public.access_invite(uuid) to authenticated;

create or replace function public.accept_access(p_token uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare r public.account_access;
begin
  if auth.uid() is null then raise exception 'Please log in first.' using errcode = '28000'; end if;
  select * into r from public.account_access where token = p_token for update;
  if r.id is null or r.status = 'revoked' then raise exception 'This invite was cancelled.'; end if;
  if r.status = 'active' then
    if r.member_id = auth.uid() then return r.business_id; end if;
    raise exception 'This invite was already used.';
  end if;
  if r.created_at < now() - interval '7 days' then raise exception 'This invite has expired. Ask for a new link.'; end if;
  if lower(r.invitee_email) <> lower(coalesce(auth.jwt() ->> 'email', '')) then raise exception 'This invite is for another email.'; end if;
  if r.owner_id = auth.uid() then raise exception 'This is your own account.'; end if;
  update public.account_access set status = 'active', member_id = auth.uid(), accepted_at = now() where id = r.id;
  return r.business_id;
end $$;
revoke all on function public.accept_access(uuid) from public, anon;
grant execute on function public.accept_access(uuid) to authenticated;

-- A helper can step away from an account they were given.
create or replace function public.leave_access(p_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.account_access set status = 'revoked' where id = p_id and member_id = auth.uid();
$$;
revoke all on function public.leave_access(uuid) from public, anon;
grant execute on function public.leave_access(uuid) to authenticated;

-- Accounts I help manage.
create or replace function public.accounts_i_manage()
returns table (id uuid, business_id uuid, business_name text, slug text, logo_url text, role text)
language sql stable security definer set search_path = '' as $$
  select a.id, b.id, b.name, b.slug, b.logo_url, a.role
    from public.account_access a join public.businesses b on b.id = a.business_id
   where a.member_id = auth.uid() and a.status = 'active'
   order by a.accepted_at desc;
$$;
revoke all on function public.accounts_i_manage() from public, anon;
grant execute on function public.accounts_i_manage() to authenticated;

-- Helpers can do what their role allows (extra policies; the owner rules stay as they are).
create policy "Helpers edit listings" on public.businesses for update to authenticated
  using (public.can_manage(id, 'full')) with check (public.can_manage(id, 'full'));
create policy "Helpers add photos" on public.business_photos for insert to authenticated with check (public.can_manage(business_id, 'posts'));
create policy "Helpers edit photos" on public.business_photos for update to authenticated using (public.can_manage(business_id, 'posts')) with check (public.can_manage(business_id, 'posts'));
create policy "Helpers remove photos" on public.business_photos for delete to authenticated using (public.can_manage(business_id, 'posts'));
create policy "Helpers add stories" on public.stories for insert to authenticated with check (public.can_manage(business_id, 'posts'));
create policy "Helpers remove stories" on public.stories for delete to authenticated using (public.can_manage(business_id, 'posts'));
create policy "Helpers see stories" on public.stories for select to authenticated using (public.can_manage(business_id, 'view'));
create policy "Helpers see promotions" on public.promotions for select to authenticated using (public.can_manage(business_id, 'ads'));
create policy "Helpers start promotions" on public.promotions for insert to authenticated with check (public.can_manage(business_id, 'ads'));
create policy "Helpers stop promotions" on public.promotions for update to authenticated using (public.can_manage(business_id, 'ads')) with check (public.can_manage(business_id, 'ads'));
create policy "Helpers upload business photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'business-photos' and public.can_manage_folder((storage.foldername(name))[1], 'posts'));
create policy "Helpers remove business photos" on storage.objects for delete to authenticated
  using (bucket_id = 'business-photos' and public.can_manage_folder((storage.foldername(name))[1], 'posts'));
create policy "Helpers see business photo files" on storage.objects for select to authenticated
  using (bucket_id = 'business-photos' and public.can_manage_folder((storage.foldername(name))[1], 'view'));

-- Only the owner can hand a business to someone else.
create or replace function public.keep_business_owner() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.owner_id is distinct from old.owner_id and auth.uid() is not null and auth.uid() is distinct from old.owner_id then
    raise exception 'Only the owner can change who owns this account.';
  end if;
  return new;
end $$;
create trigger keep_business_owner before update on public.businesses for each row execute function public.keep_business_owner();
