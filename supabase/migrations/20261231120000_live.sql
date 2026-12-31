-- Live video: a member goes live from the phone camera; others watch, comment and send hearts.
-- The video itself is carried by a live video service (Cloudflare Stream, WebRTC). These tables
-- hold everything else: who is live, the title, comments, hearts and how many are watching.

create table if not exists public.lives (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  business_id uuid references public.businesses(id) on delete set null,
  title text not null default '' check (char_length(title) <= 80),
  host_name text not null default 'Goozio member',
  host_pic text,
  host_link text,
  status text not null default 'starting' check (status in ('starting', 'live', 'ended')),
  comments_on boolean not null default true,
  heart_count bigint not null default 0,
  viewer_count integer not null default 0,
  peak_viewers integer not null default 0,
  play_url text,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now(),
  started_at timestamptz,
  host_seen_at timestamptz not null default now(),
  ended_at timestamptz,
  ended_by text check (ended_by in ('host', 'timeout', 'goozio'))
);
create index if not exists lives_now on public.lives (status, started_at desc);
create index if not exists lives_host on public.lives (host_id, created_at desc);
alter table public.lives enable row level security;

-- Anyone signed in sees lives that are on now, and the host sees their own.
-- A live whose host's phone stopped checking in (closed the app, lost signal) drops off after 90 seconds.
create policy lives_read on public.lives for select to authenticated
  using ((status = 'live' and host_seen_at > now() - interval '90 seconds') or host_id = (select auth.uid()));
-- Lives are started, changed and ended only through the functions below, so a phone can't
-- fake the host's name, the video link, the heart count or the viewer count.

-- The secret link the host's phone sends video to. Only the host can read it.
create table if not exists public.live_keys (
  live_id uuid primary key references public.lives(id) on delete cascade,
  host_id uuid not null references auth.users(id) on delete cascade,
  input_id text not null,
  publish_url text not null
);
alter table public.live_keys enable row level security;
create policy live_keys_host on public.live_keys for select to authenticated using (host_id = (select auth.uid()));

-- People the host removed from a live: they can't comment again in it.
create table if not exists public.live_blocks (
  live_id uuid not null references public.lives(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (live_id, user_id)
);
alter table public.live_blocks enable row level security;
create policy live_blocks_read on public.live_blocks for select to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.lives l where l.id = live_id and l.host_id = (select auth.uid())));

-- Comments during a live.
create table if not exists public.live_comments (
  id bigint generated always as identity primary key,
  live_id uuid not null references public.lives(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null default 'Goozio member',
  pic text,
  body text not null check (char_length(body) between 1 and 150),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists live_comments_live on public.live_comments (live_id, id);
alter table public.live_comments enable row level security;
create policy live_comments_read on public.live_comments for select to authenticated
  using (not hidden and exists (select 1 from public.lives l where l.id = live_id and (l.status = 'live' or l.host_id = (select auth.uid()))));
create policy live_comments_add on public.live_comments for insert to authenticated
  with check (user_id = (select auth.uid())
    and exists (select 1 from public.lives l where l.id = live_id and l.status = 'live' and l.comments_on)
    and not exists (select 1 from public.live_blocks k where k.live_id = live_comments.live_id and k.user_id = (select auth.uid())));

-- Comment name and picture come from the account, never from what the phone sends.
create or replace function public.live_comment_fill() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.name := public.member_name(new.user_id);
  new.pic := coalesce(
    (select m.avatar_url from public.member_profiles m where m.user_id = new.user_id),
    (select b.logo_url from public.businesses b where b.owner_id = new.user_id order by b.created_at limit 1)
  );
  new.hidden := false;
  return new;
end $$;
drop trigger if exists live_comment_fill on public.live_comments;
create trigger live_comment_fill before insert on public.live_comments for each row execute function public.live_comment_fill();

-- The host hides a comment.
create or replace function public.live_hide_comment(p_comment bigint) returns void
language sql security definer set search_path = '' as $$
  update public.live_comments c set hidden = true
  where c.id = p_comment and exists (select 1 from public.lives l where l.id = c.live_id and l.host_id = (select auth.uid()));
$$;
grant execute on function public.live_hide_comment(bigint) to authenticated;

-- Hearts: viewers tap as often as they like; the phone sends them in small batches.
create or replace function public.live_hearts(p_live uuid, p_n integer) returns void
language sql security definer set search_path = '' as $$
  update public.lives set heart_count = heart_count + least(greatest(p_n, 0), 50)
  where id = p_live and status = 'live' and (select auth.uid()) is not null;
$$;
grant execute on function public.live_hearts(uuid, integer) to authenticated;

-- Who is watching right now: each viewer's phone checks in every 20 seconds.
create table if not exists public.live_viewers (
  live_id uuid not null references public.lives(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (live_id, user_id)
);
alter table public.live_viewers enable row level security;

create or replace function public.live_here(p_live uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if (select auth.uid()) is null then return 0; end if;
  if exists (select 1 from public.lives l where l.id = p_live and l.status = 'live' and l.host_id <> (select auth.uid())) then
    insert into public.live_viewers (live_id, user_id, seen_at) values (p_live, (select auth.uid()), now())
    on conflict (live_id, user_id) do update set seen_at = now();
  end if;
  select count(*) into n from public.live_viewers v where v.live_id = p_live and v.seen_at > now() - interval '45 seconds';
  update public.lives set viewer_count = n, peak_viewers = greatest(peak_viewers, n) where id = p_live and status = 'live';
  return n;
end $$;
grant execute on function public.live_here(uuid) to authenticated;

-- Start a live. The server calls this after the video service made the links.
create or replace function public.live_begin(p_title text, p_business uuid, p_input text, p_publish text, p_play text, p_lat double precision, p_lng double precision)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); b record; m record; new_id uuid;
begin
  if me is null then raise exception 'Log in to go live'; end if;
  if p_play !~ '^https://customer-[a-z0-9]+\.cloudflarestream\.com/' or p_publish !~ '^https://customer-[a-z0-9]+\.cloudflarestream\.com/' then
    raise exception 'Bad live link';
  end if;
  -- One live at a time: end any earlier one that was left open.
  update public.lives set status = 'ended', ended_at = now(), ended_by = 'timeout' where host_id = me and status <> 'ended';
  if p_business is not null then
    select id, name, slug, logo_url into b from public.businesses where id = p_business and owner_id = me;
    if b.id is null then raise exception 'Not your business'; end if;
  end if;
  select avatar_url into m from public.member_profiles where user_id = me;
  insert into public.lives (host_id, business_id, title, host_name, host_pic, host_link, play_url, lat, lng)
  values (me, b.id, left(coalesce(trim(p_title), ''), 80),
    coalesce(b.name, public.member_name(me)),
    coalesce(b.logo_url, m.avatar_url),
    case when b.slug is not null then '/b/' || b.slug else '/u/' || me::text end,
    p_play, p_lat, p_lng)
  returning id into new_id;
  insert into public.live_keys (live_id, host_id, input_id, publish_url) values (new_id, me, p_input, p_publish);
  return new_id;
end $$;
grant execute on function public.live_begin(text, uuid, text, text, text, double precision, double precision) to authenticated;

-- The host's video is flowing: show the live to everyone.
create or replace function public.live_on(p_live uuid) returns void
language sql security definer set search_path = '' as $$
  update public.lives set status = 'live', started_at = coalesce(started_at, now()), host_seen_at = now()
  where id = p_live and host_id = (select auth.uid()) and status = 'starting';
$$;
grant execute on function public.live_on(uuid) to authenticated;

-- The host's phone checks in every 20 seconds while live.
create or replace function public.live_ping(p_live uuid) returns void
language sql security definer set search_path = '' as $$
  update public.lives set host_seen_at = now() where id = p_live and host_id = (select auth.uid()) and status <> 'ended';
$$;
grant execute on function public.live_ping(uuid) to authenticated;

-- The host turns comments on or off.
create or replace function public.live_comments_set(p_live uuid, p_on boolean) returns void
language sql security definer set search_path = '' as $$
  update public.lives set comments_on = p_on where id = p_live and host_id = (select auth.uid());
$$;
grant execute on function public.live_comments_set(uuid, boolean) to authenticated;

-- End a live. Returns the video input id so the server can delete it at the video service.
create or replace function public.live_end(p_live uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare k text;
begin
  update public.lives set status = 'ended', ended_at = now(), ended_by = 'host', viewer_count = 0
  where id = p_live and host_id = (select auth.uid()) and status <> 'ended';
  select input_id into k from public.live_keys where live_id = p_live and host_id = (select auth.uid());
  return k;
end $$;
grant execute on function public.live_end(uuid) to authenticated;

-- The host removes someone from the live: their comments are hidden and they can't comment again.
create or replace function public.live_remove(p_live uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.lives where id = p_live and host_id = (select auth.uid())) then return; end if;
  insert into public.live_blocks (live_id, user_id) values (p_live, p_user) on conflict do nothing;
  update public.live_comments set hidden = true where live_id = p_live and user_id = p_user;
end $$;
grant execute on function public.live_remove(uuid, uuid) to authenticated;

-- Reports from viewers while a live is on (reviewed by Goozio).
create table if not exists public.live_reports (
  id bigint generated always as identity primary key,
  live_id uuid not null references public.lives(id) on delete cascade,
  reporter uuid not null default auth.uid() references auth.users(id) on delete cascade,
  reason text not null check (reason in ('nudity', 'violence', 'hate', 'harassment', 'minor', 'dangerous', 'scam', 'copyright', 'other')),
  details text check (char_length(details) <= 500),
  created_at timestamptz not null default now()
);
alter table public.live_reports enable row level security;
create policy live_reports_add on public.live_reports for insert to authenticated with check (reporter = (select auth.uid()));

-- Changes reach phones at once (comments, hearts, viewer count, live ended).
do $$ begin
  alter publication supabase_realtime add table public.lives;
exception when duplicate_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.live_comments;
exception when duplicate_object then null; end $$;
