-- Live support chat: each member has one conversation with Goozio support.
-- Support staff are listed in support_admins (added by hand) and answer from /support.
create table if not exists public.support_admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.support_admins enable row level security;

create or replace function public.is_support_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.support_admins where user_id = auth.uid())
$$;

create table if not exists public.support_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sender uuid not null references auth.users(id) on delete cascade,
  from_staff boolean not null default false,
  body text not null check (char_length(body) between 1 and 2000),
  topic text check (char_length(topic) <= 60),
  created_at timestamptz not null default now()
);
create index if not exists support_messages_user_created on public.support_messages (user_id, created_at);
alter table public.support_messages enable row level security;
create policy support_read on public.support_messages for select
  using (user_id = (select auth.uid()) or (select public.is_support_admin()));
create policy support_write on public.support_messages for insert
  with check (sender = (select auth.uid()) and (
    (user_id = (select auth.uid()) and not from_staff)
    or (from_staff and (select public.is_support_admin()))));

-- Inbox for support staff: one row per person who wrote in, newest first.
create or replace function public.support_threads() returns table (user_id uuid, label text, last_body text, last_at timestamptz, needs_reply boolean, topic text)
language sql stable security definer set search_path = public as $$
  select m.user_id,
    coalesce((select b.name from public.businesses b where b.owner_id = m.user_id order by b.created_at limit 1),
             nullif(u.raw_user_meta_data->>'name', ''), u.email, 'Member') as label,
    m.body, m.created_at, not m.from_staff,
    (select t.topic from public.support_messages t where t.user_id = m.user_id and t.topic is not null order by t.created_at desc limit 1)
  from (select distinct on (sm.user_id) sm.* from public.support_messages sm order by sm.user_id, sm.created_at desc) m
  join auth.users u on u.id = m.user_id
  where public.is_support_admin()
  order by m.created_at desc
$$;
revoke all on function public.support_threads() from public, anon;
grant execute on function public.support_threads() to authenticated;
grant execute on function public.is_support_admin() to authenticated;
