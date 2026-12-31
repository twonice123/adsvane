-- Pause and come back: the host can leave the live screen (a call, another app) and come back.
-- Viewers see "be right back" while paused. A live whose host has been gone 5 minutes ends by itself.
alter table public.lives add column if not exists paused boolean not null default false;

-- Viewers keep seeing a paused live (with the pause screen) until it ends.
drop policy if exists lives_read on public.lives;
create policy lives_read on public.lives for select to authenticated
  using ((status = 'live' and host_seen_at > now() - interval '5 minutes') or host_id = (select auth.uid()));

-- The host's phone pauses (left the screen) or un-pauses (came back).
create or replace function public.live_pause(p_live uuid, p_on boolean) returns void
language sql security definer set search_path = '' as $$
  update public.lives set paused = p_on, host_seen_at = now()
  where id = p_live and host_id = (select auth.uid()) and status = 'live';
$$;
grant execute on function public.live_pause(uuid, boolean) to authenticated;

-- The host comes back to a live that is still on: returns what the phone needs to send video again.
create or replace function public.live_resume(p_live uuid)
returns table (publish_url text, title text, started_at timestamptz, comments_on boolean, viewer_count integer, peak_viewers integer, heart_count bigint)
language sql security definer set search_path = '' as $$
  select k.publish_url, l.title, l.started_at, l.comments_on, l.viewer_count, l.peak_viewers, l.heart_count
  from public.lives l join public.live_keys k on k.live_id = l.id
  where l.id = p_live and l.host_id = (select auth.uid()) and l.status = 'live'
    and l.host_seen_at > now() - interval '5 minutes';
$$;
grant execute on function public.live_resume(uuid) to authenticated;

-- Ends lives whose host has been gone 5 minutes (runs every minute).
create or replace function public.live_sweep() returns void
language sql security definer set search_path = '' as $$
  update public.lives set status = 'ended', ended_at = now(), ended_by = 'timeout', viewer_count = 0, paused = false
  where status <> 'ended' and host_seen_at < now() - interval '5 minutes';
$$;
revoke execute on function public.live_sweep() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('goozio-live-sweep', '* * * * *', 'select public.live_sweep()');
select public.live_sweep();
