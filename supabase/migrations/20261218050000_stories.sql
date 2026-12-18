-- Stories: a photo or short video on a business's profile picture, gone after 24 hours.
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  path text not null,
  url text not null,
  poster_url text,
  is_video boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists stories_business_created on public.stories (business_id, created_at desc);
alter table public.stories enable row level security;

-- Anyone can see stories from the last 24 hours; owners can always see their own.

create policy stories_read on public.stories for select
  using (created_at > now() - interval '24 hours'
    or exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

create policy stories_insert on public.stories for insert
  with check (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));

create policy stories_delete on public.stories for delete
  using (exists (select 1 from public.businesses b where b.id = business_id and b.owner_id = (select auth.uid())));
