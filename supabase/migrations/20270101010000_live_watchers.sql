-- The host taps the viewer count to see who is watching right now (checked in within 45 seconds).
-- Only the host of the live gets the list.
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
  limit 200;
$$;
revoke execute on function public.live_watchers(uuid) from public, anon;
grant execute on function public.live_watchers(uuid) to authenticated;
