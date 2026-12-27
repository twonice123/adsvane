-- Personal accounts can post too. Their posts live on a hidden "personal page"
-- row (businesses.personal = true), so the whole posting flow is shared. These
-- rows never show in business search, listings, Explore or Clips.
alter table public.businesses add column if not exists personal boolean not null default false;
create index if not exists businesses_personal_owner_idx on public.businesses(owner_id) where personal;

create or replace function public.ensure_personal_page() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  pid uuid;
  nm text;
begin
  if uid is null then raise exception 'Please log in first.' using errcode = '28000'; end if;
  select id into pid from public.businesses where owner_id = uid and personal limit 1;
  if pid is not null then return pid; end if;
  nm := left(coalesce((select c.first_name from public.customers c where c.user_id = uid limit 1), 'Goozio member'), 120);
  insert into public.businesses (owner_id, slug, name, category, city, state, show_address, personal, logo_url, logo_focus)
  values (uid, 'me-' || replace(uid::text, '-', ''), nm, 'Personal', '', '', false, true,
          (select m.avatar_url from public.member_profiles m where m.user_id = uid),
          (select m.avatar_focus from public.member_profiles m where m.user_id = uid))
  returning id into pid;
  return pid;
end $$;
revoke all on function public.ensure_personal_page() from public, anon;
grant execute on function public.ensure_personal_page() to authenticated;
