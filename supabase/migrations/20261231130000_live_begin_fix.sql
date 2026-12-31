-- live_begin: work when no business is picked (record b was unassigned).
create or replace function public.live_begin(p_title text, p_business uuid, p_input text, p_publish text, p_play text, p_lat double precision, p_lng double precision)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := (select auth.uid()); b_id uuid; b_name text; b_slug text; b_logo text; m_pic text; new_id uuid;
begin
  if me is null then raise exception 'Log in to go live'; end if;
  if p_play !~ '^https://customer-[a-z0-9]+\.cloudflarestream\.com/' or p_publish !~ '^https://customer-[a-z0-9]+\.cloudflarestream\.com/' then
    raise exception 'Bad live link';
  end if;
  -- One live at a time: end any earlier one that was left open.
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
end $$;
