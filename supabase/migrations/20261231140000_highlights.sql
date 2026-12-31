-- Highlights: named circles on a business profile that keep stories (or new
-- photos/videos) after the 24 hours are over. Anyone can watch them.
create table if not exists public.highlights (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 20),
  cover_url text,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists highlights_business on public.highlights (business_id, position, created_at);

create table if not exists public.highlight_items (
  id uuid primary key default gen_random_uuid(),
  highlight_id uuid not null references public.highlights(id) on delete cascade,
  business_id uuid not null references public.businesses(id) on delete cascade,
  story_id uuid,
  path text not null,
  url text not null,
  poster_url text,
  is_video boolean not null default false,
  position int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists highlight_items_hl on public.highlight_items (highlight_id, position, created_at);
create index if not exists highlight_items_path on public.highlight_items (business_id, path);

alter table public.highlights enable row level security;
alter table public.highlight_items enable row level security;

create policy highlights_read on public.highlights for select using (true);
create policy highlights_add on public.highlights for insert to authenticated with check (public.can_manage(business_id, 'posts'));
create policy highlights_edit on public.highlights for update to authenticated using (public.can_manage(business_id, 'posts')) with check (public.can_manage(business_id, 'posts'));
create policy highlights_remove on public.highlights for delete to authenticated using (public.can_manage(business_id, 'posts'));

create policy highlight_items_read on public.highlight_items for select using (true);
create policy highlight_items_add on public.highlight_items for insert to authenticated
  with check (public.can_manage(business_id, 'posts')
    and exists (select 1 from public.highlights h where h.id = highlight_id and h.business_id = highlight_items.business_id));
create policy highlight_items_remove on public.highlight_items for delete to authenticated using (public.can_manage(business_id, 'posts'));

-- Blocked accounts can't add highlights.
create policy copyright_block_highlights on public.highlights as restrictive for insert to authenticated
  with check (not public.copyright_blocked((select auth.uid())));
create policy copyright_block_highlight_items on public.highlight_items as restrictive for insert to authenticated
  with check (not public.copyright_blocked((select auth.uid())));
