-- Personal accounts get a profile like a business page: picture and bio.
-- No address, phone or contact here: those come with "Switch to business".
create table if not exists public.member_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  bio text check (char_length(bio) <= 2000),
  avatar_url text,
  avatar_focus text,
  updated_at timestamptz not null default now()
);
alter table public.member_profiles enable row level security;
create policy "Anyone sees member profiles" on public.member_profiles for select to anon, authenticated using (true);
create policy "Members add own profile" on public.member_profiles for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Members edit own profile" on public.member_profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Profile pictures of personal accounts: business-photos/members/<user id>/...
create policy "Members upload own picture" on storage.objects for insert to authenticated
  with check (bucket_id = 'business-photos' and (storage.foldername(name))[1] = 'members' and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "Members see own picture files" on storage.objects for select to authenticated
  using (bucket_id = 'business-photos' and (storage.foldername(name))[1] = 'members' and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy "Members remove own picture" on storage.objects for delete to authenticated
  using (bucket_id = 'business-photos' and (storage.foldername(name))[1] = 'members' and (storage.foldername(name))[2] = (select auth.uid())::text);
