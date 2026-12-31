-- "Was this helpful?" answers from Help Center articles.
create table if not exists public.help_feedback (
  id bigint generated always as identity primary key,
  slug text not null check (char_length(slug) <= 80),
  helpful boolean not null,
  user_id uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.help_feedback enable row level security;
drop policy if exists "Anyone can rate a help article" on public.help_feedback;
create policy "Anyone can rate a help article" on public.help_feedback
  for insert to anon, authenticated with check (user_id is null or user_id = auth.uid());
drop policy if exists "Support staff read help ratings" on public.help_feedback;
create policy "Support staff read help ratings" on public.help_feedback
  for select to authenticated using (public.is_support_admin());
