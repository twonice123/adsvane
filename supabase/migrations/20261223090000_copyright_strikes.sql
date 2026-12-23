-- Copyright reports, part 2 (like Instagram and TikTok): a report number, the owner of the
-- content saved on the report, and copyright strikes. Each removed post, video or sound after a
-- copyright report is one strike for 90 days. With 3 active strikes the account's page is
-- turned off for others and it can't post, until a strike expires or an appeal is accepted.

alter table public.content_reports add column if not exists ref bigint generated always as identity;
alter table public.content_reports add column if not exists owner_id uuid;
create unique index if not exists content_reports_ref on public.content_reports (ref);
create index if not exists content_reports_owner on public.content_reports (owner_id, status, handled_at);

-- Active copyright strikes: removed items (one per post or sound) in the last 90 days.
create or replace function public.copyright_strikes(p_user uuid) returns int
language sql stable security definer set search_path = public as $$
  select count(distinct coalesce(r.photo_id, r.sound_id))::int
  from public.content_reports r
  where r.owner_id = p_user and r.reason = 'copyright' and r.status = 'removed'
    and r.handled_at > now() - interval '90 days'
$$;
revoke all on function public.copyright_strikes(uuid) from public, anon;
grant execute on function public.copyright_strikes(uuid) to authenticated;

create or replace function public.copyright_blocked(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.copyright_strikes(p_user) >= 3
$$;
revoke all on function public.copyright_blocked(uuid) from public;
grant execute on function public.copyright_blocked(uuid) to anon, authenticated;

-- Pages of blocked accounts are hidden from everyone but the owner.
create or replace function public.business_visible(p_business uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.businesses b
    where b.id = p_business
      and (b.owner_id = (select auth.uid()) or (
        not exists (select 1 from public.account_pauses p where p.user_id = b.owner_id)
        and not public.copyright_blocked(b.owner_id)))
  );
$$;

-- Blocked accounts can't post photos, videos, stories or sounds.
create policy copyright_block_posts on public.business_photos as restrictive for insert to authenticated
  with check (not public.copyright_blocked((select auth.uid())));
create policy copyright_block_stories on public.stories as restrictive for insert to authenticated
  with check (not public.copyright_blocked((select auth.uid())));
create policy copyright_block_sounds on public.sounds as restrictive for insert to authenticated
  with check (not public.copyright_blocked((select auth.uid())));

-- Staff list with report numbers and active strikes.
create or replace function public.report_list()
returns table (
  id uuid, ref bigint, created_at timestamptz, status text, reason text, relation text, original text, original_link text,
  details text, full_name text, contact_email text, label text, reporter_email text,
  photo_id uuid, sound_id uuid, media_url text, poster_url text, post_text text,
  biz_name text, biz_slug text, sound_title text, owner_id uuid, owner_strikes int
)
language sql stable security definer set search_path = public as $$
  select r.id, r.ref, r.created_at, r.status, r.reason, r.relation, r.original, r.original_link,
    r.details, r.full_name, r.contact_email, r.label, u.email::text,
    r.photo_id, r.sound_id, coalesce(p.url, s.url), p.poster_url, coalesce(p.title, p.post_text, p.caption),
    b.name, b.slug, s.title, coalesce(r.owner_id, b.owner_id, s.added_by),
    public.copyright_strikes(coalesce(r.owner_id, b.owner_id, s.added_by))
  from public.content_reports r
  left join auth.users u on u.id = r.reporter
  left join public.business_photos p on p.id = r.photo_id
  left join public.businesses b on b.id = p.business_id
  left join public.sounds s on s.id = r.sound_id
  where public.is_support_admin()
  order by (r.status = 'open') desc, r.created_at desc
  limit 300
$$;
revoke all on function public.report_list() from public, anon;
grant execute on function public.report_list() to authenticated;

-- Staff decision, now with the report number, the owner saved on the report, and strikes.
create or replace function public.handle_report(p_report uuid, p_action text)
returns text language plpgsql security definer set search_path = public as $$
declare
  r public.content_reports;
  v_owner uuid;
  v_post uuid;
  v_what text;
  v_no text;
  v_strikes int;
begin
  if not public.is_support_admin() then raise exception 'Not allowed'; end if;
  if p_action not in ('remove', 'keep', 'restore') then raise exception 'Unknown action'; end if;
  select * into r from public.content_reports where id = p_report for update;
  if not found then raise exception 'Report not found'; end if;
  v_no := 'GZ-' || lpad(r.ref::text, 6, '0');

  if r.photo_id is not null then
    select b.owner_id, coalesce(p.post_id, p.id) into v_owner, v_post
      from public.business_photos p join public.businesses b on b.id = p.business_id where p.id = r.photo_id;
    v_what := 'post';
  elsif r.sound_id is not null then
    select added_by into v_owner from public.sounds where id = r.sound_id;
    v_what := 'sound';
  end if;
  v_owner := coalesce(v_owner, r.owner_id);

  if p_action = 'remove' then
    if r.photo_id is not null then
      update public.business_photos set removed_at = now() where id = r.photo_id or (post_id is not null and post_id = v_post);
    elsif r.sound_id is not null then
      update public.sounds set removed_at = now() where id = r.sound_id;
    end if;
    update public.content_reports set status = 'removed', handled_at = now(), handled_by = auth.uid(), owner_id = v_owner
      where status = 'open' and ((r.photo_id is not null and photo_id = r.photo_id) or (r.sound_id is not null and sound_id = r.sound_id));
    if v_owner is not null then
      v_strikes := public.copyright_strikes(v_owner);
      insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (v_owner, auth.uid(), true, true, 'Content removed',
        'Report number ' || v_no || '. We removed your ' || v_what || coalesce(' "' || left(r.label, 80) || '"', '') ||
        case r.reason when 'other' then ' because it does not follow the Goozio Terms of Service.'
          else ' after a ' || r.reason || ' report from someone who says they own the rights to it.' end ||
        case when r.reason = 'copyright' then
          ' This is copyright strike ' || least(v_strikes, 3) || ' of 3. Each strike expires after 90 days.' ||
          case when v_strikes >= 3 then ' Because your account has 3 active strikes, your page is turned off for others and you can''t post until a strike expires or an appeal is accepted.'
            else ' With 3 active strikes, your page is turned off and you can''t post.' end
        else '' end ||
        ' To appeal, open Help & support, choose Copyright appeal, and include the report number.');
    end if;
    insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (r.reporter, auth.uid(), true, true, 'Report reviewed',
      'Report number ' || v_no || '. Thank you for your report. We reviewed it and removed the ' || coalesce(v_what, 'content') || ' from Goozio.');
  elsif p_action = 'keep' then
    update public.content_reports set status = 'kept', handled_at = now(), handled_by = auth.uid(), owner_id = coalesce(owner_id, v_owner) where id = p_report;
    insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (r.reporter, auth.uid(), true, true, 'Report reviewed',
      'Report number ' || v_no || '. Thank you for your report. We reviewed it and did not find enough information to remove the ' || coalesce(v_what, 'content') ||
      '. If you have more details, such as a link to your original work, reply here.');
  else
    if r.photo_id is not null then
      update public.business_photos set removed_at = null where id = r.photo_id or (post_id is not null and post_id = v_post);
    elsif r.sound_id is not null then
      update public.sounds set removed_at = null where id = r.sound_id;
    end if;
    -- Restoring clears the strike for every report on that item.
    update public.content_reports set status = 'kept', handled_at = now(), handled_by = auth.uid()
      where status = 'removed' and ((r.photo_id is not null and photo_id = r.photo_id) or (r.sound_id is not null and sound_id = r.sound_id));
    if v_owner is not null then
      insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (v_owner, auth.uid(), true, true, 'Content restored',
        'Report number ' || v_no || '. We reviewed your appeal and restored your ' || coalesce(v_what, 'content') || '. The strike was removed, and it is visible on Goozio again.');
    end if;
  end if;
  return 'ok';
end $$;
revoke all on function public.handle_report(uuid, text) from public, anon;
grant execute on function public.handle_report(uuid, text) to authenticated;
