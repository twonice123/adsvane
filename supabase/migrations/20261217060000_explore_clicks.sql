-- What each person opens on Explore and business pages, so Explore can show
-- more of the kinds of businesses they like (about 2 of every 3 posts).
create table if not exists public.explore_clicks (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  category text not null,
  created_at timestamptz not null default now()
);
create index if not exists explore_clicks_user_idx on public.explore_clicks(user_id, created_at desc);
alter table public.explore_clicks enable row level security;
create policy explore_clicks_own_insert on public.explore_clicks for insert to authenticated with check (user_id = (select auth.uid()));
create policy explore_clicks_own_select on public.explore_clicks for select to authenticated using (user_id = (select auth.uid()));

-- Posts this person has already opened (so Explore shows new ones first).
create or replace function public.my_seen_photos(p_days integer default 7)
returns table (photo_id uuid, seen_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select v.photo_id, v.created_at from public.photo_views v
  where v.user_id = auth.uid() and v.created_at > now() - make_interval(days => greatest(1, least(p_days, 60)));
$$;
revoke all on function public.my_seen_photos(integer) from public, anon;
grant execute on function public.my_seen_photos(integer) to authenticated;
