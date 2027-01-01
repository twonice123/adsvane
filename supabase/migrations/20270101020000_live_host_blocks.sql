-- The host blocks a viewer from the viewer list: that person leaves the live right away and
-- can't see this host's lives any more (now or later).
create table if not exists public.live_host_blocks (
  host_id uuid not null references auth.users(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (host_id, user_id)
);
alter table public.live_host_blocks enable row level security;
create policy live_host_blocks_read on public.live_host_blocks for select to authenticated
  using (host_id = (select auth.uid()));

-- Blocked people don't see the host's lives (Explore row, the live page, live updates).
alter policy lives_read on public.lives using (
  (status = 'live' and host_seen_at > now() - interval '5 minutes'
    and not exists (select 1 from public.live_host_blocks k where k.host_id = lives.host_id and k.user_id = (select auth.uid())))
  or host_id = (select auth.uid())
);

create or replace function public.live_block_viewer(p_live uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare h uuid;
begin
  select host_id into h from public.lives where id = p_live and host_id = (select auth.uid());
  if h is null or p_user = h then return; end if;
  insert into public.live_host_blocks (host_id, user_id) values (h, p_user) on conflict do nothing;
  insert into public.live_blocks (live_id, user_id) values (p_live, p_user) on conflict do nothing;
  update public.live_comments set hidden = true where live_id = p_live and user_id = p_user;
  update public.live_viewers set seen_at = '2000-01-01' where live_id = p_live and user_id = p_user;
  update public.lives set viewer_count = (select count(*) from public.live_viewers v where v.live_id = p_live and v.seen_at > now() - interval '45 seconds')
  where id = p_live and status = 'live';
end $$;
revoke execute on function public.live_block_viewer(uuid, uuid) from public, anon;
grant execute on function public.live_block_viewer(uuid, uuid) to authenticated;

-- A viewer's check-in: -1 tells a blocked viewer's phone to leave the live.
create or replace function public.live_here(p_live uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if (select auth.uid()) is null then return 0; end if;
  if exists (select 1 from public.lives l join public.live_host_blocks k on k.host_id = l.host_id
             where l.id = p_live and k.user_id = (select auth.uid())) then
    return -1;
  end if;
  if exists (select 1 from public.lives l where l.id = p_live and l.status = 'live' and l.host_id <> (select auth.uid())) then
    insert into public.live_viewers (live_id, user_id, seen_at) values (p_live, (select auth.uid()), now())
    on conflict (live_id, user_id) do update set seen_at = now();
  end if;
  select count(*) into n from public.live_viewers v where v.live_id = p_live and v.seen_at > now() - interval '45 seconds';
  update public.lives set viewer_count = n, peak_viewers = greatest(peak_viewers, n) where id = p_live and status = 'live';
  return n;
end $$;

-- Viewer list: no cap of 200, so a big live can scroll through everyone.
create or replace function public.live_watchers(p_live uuid)
returns table (user_id uuid, name text, pic text, link text)
language sql stable security definer set search_path = '' as $$
  select v.user_id,
    public.member_name(v.user_id),
    coalesce(
      (select m.avatar_url from public.member_profiles m where m.user_id = v.user_id),
      (select b.logo_url from public.businesses b where b.owner_id = v.user_id order by b.created_at limit 1)
    ),
    coalesce(
      (select '/b/' || b.slug from public.businesses b where b.owner_id = v.user_id and b.slug is not null order by b.created_at limit 1),
      '/u/' || v.user_id::text
    )
  from public.live_viewers v
  join public.lives l on l.id = v.live_id
  where v.live_id = p_live
    and l.host_id = (select auth.uid())
    and v.seen_at > now() - interval '45 seconds'
  order by v.seen_at desc
  limit 5000;
$$;
