-- Copyright and trademark reports. Members report a post, video or shared sound; support staff
-- (support_admins) review each report and remove the content or keep it. Removed content is
-- hidden from everyone, and the owner and the reporter get a message in Help & support.

-- 1. Removed content stays in the database (for a counter-notice) but nobody sees it.
alter table public.business_photos add column if not exists removed_at timestamptz;
alter table public.sounds add column if not exists removed_at timestamptz;

-- Only support staff can set or clear removed_at (owners can still edit everything else).
create or replace function public.keep_removed_at() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.removed_at is distinct from old.removed_at and not public.is_support_admin() then
    new.removed_at := old.removed_at;
  end if;
  return new;
end $$;
create or replace trigger business_photos_keep_removed before update on public.business_photos
  for each row execute function public.keep_removed_at();
create or replace trigger sounds_keep_removed before update on public.sounds
  for each row execute function public.keep_removed_at();

alter policy "Photos are public" on public.business_photos
  using (removed_at is null and public.business_visible(business_id) and public.post_visible(business_id, audience));
alter policy "Sounds are public" on public.sounds
  using (removed_at is null and (not hidden or added_by = (select auth.uid())));

create or replace function public.post_allows(p_photo uuid, p_what text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.business_photos p
    where p.id = p_photo
      and p.removed_at is null
      and public.post_visible(p.business_id, p.audience)
      and case p_what when 'comment' then p.allow_comments when 'repost' then p.allow_reposts else false end
  );
$$;

-- 2. The reports.
-- No foreign keys on purpose: a report is kept as a record even after the content or an
-- account is gone (label keeps what it was about).
create table if not exists public.content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null default auth.uid(),
  photo_id uuid,
  sound_id uuid,
  label text check (char_length(label) <= 200),
  reason text not null check (reason in ('copyright', 'trademark', 'other')),
  -- 'owner' = I own the rights, 'agent' = I'm authorized to act for the owner
  relation text check (relation in ('owner', 'agent')),
  original text check (char_length(original) <= 1000),
  original_link text check (original_link is null or (char_length(original_link) <= 500 and original_link ~* '^https?://')),
  details text check (char_length(details) <= 2000),
  full_name text check (char_length(full_name) <= 120),
  contact_email text check (char_length(contact_email) <= 254),
  -- good-faith and accuracy statements (required for copyright and trademark reports)
  sworn boolean not null default false,
  status text not null default 'open' check (status in ('open', 'removed', 'kept')),
  created_at timestamptz not null default now(),
  handled_at timestamptz,
  handled_by uuid
);
create index if not exists content_reports_status_created on public.content_reports (status, created_at desc);
alter table public.content_reports enable row level security;

create policy reports_insert on public.content_reports for insert to authenticated
  with check (
    reporter = (select auth.uid())
    and status = 'open' and handled_at is null and handled_by is null
    and (photo_id is not null or sound_id is not null)
    and (reason = 'other' or (sworn and relation is not null and char_length(coalesce(full_name, '')) >= 2 and char_length(coalesce(original, '')) >= 3))
  );
create policy reports_read on public.content_reports for select to authenticated
  using (reporter = (select auth.uid()) or (select public.is_support_admin()));

-- 3. Staff list: every report with a preview of the content and how many times the
-- content's owner already had something removed (repeat infringers).
create or replace function public.report_queue()
returns table (
  id uuid, created_at timestamptz, status text, reason text, relation text, original text, original_link text,
  details text, full_name text, contact_email text, label text, reporter_email text,
  photo_id uuid, sound_id uuid, media_url text, poster_url text, post_text text,
  biz_name text, biz_slug text, sound_title text, owner_id uuid, owner_strikes int
)
language sql stable security definer set search_path = public as $$
  select r.id, r.created_at, r.status, r.reason, r.relation, r.original, r.original_link,
    r.details, r.full_name, r.contact_email, r.label, u.email::text,
    r.photo_id, r.sound_id, coalesce(p.url, s.url), p.poster_url, coalesce(p.title, p.post_text, p.caption),
    b.name, b.slug, s.title, coalesce(b.owner_id, s.added_by),
    (select count(*)::int from public.content_reports r2
       left join public.business_photos p2 on p2.id = r2.photo_id
       left join public.businesses b2 on b2.id = p2.business_id
       left join public.sounds s2 on s2.id = r2.sound_id
     where r2.status = 'removed' and coalesce(b2.owner_id, s2.added_by) = coalesce(b.owner_id, s.added_by))
  from public.content_reports r
  left join auth.users u on u.id = r.reporter
  left join public.business_photos p on p.id = r.photo_id
  left join public.businesses b on b.id = p.business_id
  left join public.sounds s on s.id = r.sound_id
  where public.is_support_admin()
  order by (r.status = 'open') desc, r.created_at desc
  limit 300
$$;
revoke all on function public.report_queue() from public, anon;
grant execute on function public.report_queue() to authenticated;

-- 4. Staff decision: 'remove' hides the content (the whole post, all its pictures),
-- 'keep' closes the report, 'restore' puts removed content back (after a counter-notice).
create or replace function public.handle_report(p_report uuid, p_action text)
returns text language plpgsql security definer set search_path = public as $$
declare
  r public.content_reports;
  v_owner uuid;
  v_post uuid;
  v_what text;
begin
  if not public.is_support_admin() then raise exception 'Not allowed'; end if;
  if p_action not in ('remove', 'keep', 'restore') then raise exception 'Unknown action'; end if;
  select * into r from public.content_reports where id = p_report for update;
  if not found then raise exception 'Report not found'; end if;

  if r.photo_id is not null then
    select b.owner_id, coalesce(p.post_id, p.id) into v_owner, v_post
      from public.business_photos p join public.businesses b on b.id = p.business_id where p.id = r.photo_id;
    v_what := 'post';
  elsif r.sound_id is not null then
    select added_by into v_owner from public.sounds where id = r.sound_id;
    v_what := 'sound';
  end if;

  if p_action = 'remove' then
    if r.photo_id is not null then
      update public.business_photos set removed_at = now() where id = r.photo_id or (post_id is not null and post_id = v_post);
    elsif r.sound_id is not null then
      update public.sounds set removed_at = now() where id = r.sound_id;
    end if;
    update public.content_reports set status = 'removed', handled_at = now(), handled_by = auth.uid()
      where status = 'open' and ((r.photo_id is not null and photo_id = r.photo_id) or (r.sound_id is not null and sound_id = r.sound_id));
    if v_owner is not null then
      insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (v_owner, auth.uid(), true, true, 'Content removed',
        'We removed your ' || v_what || coalesce(' "' || left(r.label, 80) || '"', '') ||
        case r.reason when 'other' then ' because it does not follow the Goozio Terms of Service.'
          else ' after a ' || r.reason || ' report from someone who says they own the rights to it.' end ||
        ' Repeated removals can lead to your account being restricted. ' ||
        'If you believe this was a mistake, or you have permission to use the material, reply here with an explanation and we will review it.');
    end if;
    insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (r.reporter, auth.uid(), true, true, 'Report reviewed',
      'Thank you for your report. We reviewed it and removed the ' || v_what || ' from Goozio.');
  elsif p_action = 'keep' then
    update public.content_reports set status = 'kept', handled_at = now(), handled_by = auth.uid() where id = p_report;
    insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (r.reporter, auth.uid(), true, true, 'Report reviewed',
      'Thank you for your report. We reviewed it and did not find enough information to remove the ' || coalesce(v_what, 'content') ||
      '. If you have more details, such as a link to your original work, reply here.');
  else
    if r.photo_id is not null then
      update public.business_photos set removed_at = null where id = r.photo_id or (post_id is not null and post_id = v_post);
    elsif r.sound_id is not null then
      update public.sounds set removed_at = null where id = r.sound_id;
    end if;
    update public.content_reports set status = 'kept', handled_at = now(), handled_by = auth.uid() where id = p_report;
    if v_owner is not null then
      insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (v_owner, auth.uid(), true, true, 'Content restored',
        'We reviewed your request and restored your ' || v_what || '. It is visible on Goozio again.');
    end if;
  end if;
  return 'ok';
end $$;
revoke all on function public.handle_report(uuid, text) from public, anon;
grant execute on function public.handle_report(uuid, text) to authenticated;
