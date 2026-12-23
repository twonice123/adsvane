-- Copyright reports, part 3: when a report is kept up, the reporter can ask for a second
-- review (Help & support > Copyright appeal). Staff reopen the report with 'reopen'.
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
  if p_action not in ('remove', 'keep', 'restore', 'reopen') then raise exception 'Unknown action'; end if;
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
      'Report number ' || v_no || '. Thank you for your report. We reviewed it and kept the ' || coalesce(v_what, 'content') ||
      ' up, because the report did not show enough proof that you own the original. ' ||
      'If you have more proof, you can ask for a second review: open Help & support, choose Copyright appeal, and send the report number, ' ||
      'the link to your original, and proof that it is yours (for example where and when you first posted it, or the original file).');
  elsif p_action = 'reopen' then
    update public.content_reports set status = 'open', handled_at = null, handled_by = null where id = p_report;
    insert into public.support_messages (user_id, sender, from_staff, auto, topic, body) values (r.reporter, auth.uid(), true, true, 'Report reviewed',
      'Report number ' || v_no || '. We received your request and are taking a second look at your report. We will get back to you within 24 to 48 hours.');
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
