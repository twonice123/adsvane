-- Going LIVE needs a date of birth on file showing 18+ and an account that isn't disabled.
-- (The "I'm 18 or older" checkbox on the Live screen was removed; this is the real check.)
create or replace function public.live_age_ok(p_user uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists (
    select 1 from public.birthdates b
    where b.user_id = p_user
      and b.birth_date <= (current_date - make_interval(years => public.min_age()))::date
  ) and not exists (
    select 1 from public.account_disabled d where d.user_id = p_user and d.restored_at is null
  )
$$;
revoke all on function public.live_age_ok(uuid) from public, anon, authenticated;

create or replace function public.can_go_live() returns boolean
language sql stable security definer set search_path to '' as $$ select public.live_age_ok((select auth.uid())) $$;
revoke all on function public.can_go_live() from public, anon;
grant execute on function public.can_go_live() to authenticated;

create or replace function public.live_begin(p_title text, p_business uuid, p_input text, p_publish text, p_play text, p_lat double precision, p_lng double precision)
 returns uuid language plpgsql security definer set search_path to '' as $function$
declare me uuid := (select auth.uid()); b_id uuid; b_name text; b_slug text; b_logo text; m_pic text; new_id uuid;
begin
  if me is null then raise exception 'Log in to go live'; end if;
  if not public.live_age_ok(me) then raise exception 'You must be 18 or older to go live'; end if;
  if p_play !~ '^https://customer-[a-z0-9]+\.cloudflarestream\.com/' or p_publish !~ '^https://customer-[a-z0-9]+\.cloudflarestream\.com/' then
    raise exception 'Bad live link';
  end if;
  update public.lives set status = 'ended', ended_at = now(), ended_by = 'timeout' where host_id = me and status <> 'ended';
  if p_business is not null then
    select id, name, slug, logo_url into b_id, b_name, b_slug, b_logo from public.businesses where id = p_business and owner_id = me;
    if b_id is null then raise exception 'Not your business'; end if;
  end if;
  select avatar_url into m_pic from public.member_profiles where user_id = me;
  insert into public.lives (host_id, business_id, title, host_name, host_pic, host_link, play_url, lat, lng)
  values (me, b_id, left(coalesce(trim(p_title), ''), 80),
    coalesce(b_name, public.member_name(me)),
    coalesce(b_logo, m_pic),
    case when b_slug is not null then '/b/' || b_slug else '/u/' || me::text end,
    p_play, p_lat, p_lng)
  returning id into new_id;
  insert into public.live_keys (live_id, host_id, input_id, publish_url) values (new_id, me, p_input, p_publish);
  return new_id;
end $function$;
