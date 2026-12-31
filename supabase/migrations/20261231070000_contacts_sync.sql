-- Settings > Contacts and location: suggest my account to people who have my phone
-- number or email in their contacts, and contacts a member picked from their phone.
-- Contacts are stored only as SHA-256 hashes (lowercased email, or the last 10 digits
-- of a phone number), never as names or readable numbers.
alter table public.security_settings add column if not exists suggest_contacts boolean not null default false;

create table if not exists public.synced_contacts (
  user_id uuid not null default auth.uid(),
  h text not null check (h ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now(),
  primary key (user_id, h)
);
alter table public.synced_contacts enable row level security;
create policy "Own synced contacts" on public.synced_contacts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- People in my synced contacts who allow being suggested, with their page.
create or replace function public.contact_matches()
returns table (user_id uuid, name text, slug text, logo_url text, personal boolean)
language sql stable security definer set search_path = public as $$
  with mine as (
    select h from public.synced_contacts where synced_contacts.user_id = auth.uid()
  ), people as (
    select u.id from auth.users u
    join public.security_settings s on s.user_id = u.id
    where s.suggest_contacts and u.id <> auth.uid() and (
      encode(sha256(convert_to(lower(trim(u.email)), 'UTF8')), 'hex') in (select h from mine)
      or (s.phone is not null and length(regexp_replace(s.phone, '\D', '', 'g')) >= 7
          and encode(sha256(convert_to(right(regexp_replace(s.phone, '\D', '', 'g'), 10), 'UTF8')), 'hex') in (select h from mine))
    )
  )
  select distinct on (b.owner_id) b.owner_id, b.name, b.slug, b.logo_url, b.personal
  from public.businesses b join people p on p.id = b.owner_id
  order by b.owner_id, b.personal asc, b.created_at asc
  limit 200;
$$;
revoke all on function public.contact_matches() from public, anon;
grant execute on function public.contact_matches() to authenticated;
