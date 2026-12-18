-- App renamed from AdsVane to Goozio: default member name.
create or replace function public.member_name(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select c.first_name from public.customers c where c.user_id = p_user or c.id = p_user limit 1),
    (select b.name from public.businesses b where b.owner_id = p_user order by b.created_at limit 1),
    'Goozio member'
  );
$$;
alter table public.photo_comments alter column name set default 'Goozio member';
