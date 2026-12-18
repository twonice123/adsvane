-- Automatic first answer in Help & support: topic help + "a live agent will join shortly".
-- Sent when a member starts a new question (topic set) or writes after 2 quiet hours.
alter table public.support_messages add column if not exists auto boolean not null default false;
-- The account the question is about (the member's own email, or another account they typed).
alter table public.support_messages add column if not exists about_email text check (char_length(about_email) <= 254);

create or replace function public.support_auto_reply() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  help text;
begin
  if new.from_staff then return new; end if;
  if new.topic is null and exists (
    select 1 from public.support_messages m
    where m.user_id = new.user_id and m.from_staff and m.created_at > now() - interval '2 hours'
  ) then return new; end if;
  help := case new.topic
    when 'Page disabled' then 'Pages can be turned off after many reports or when something breaks our rules. If you haven''t already, tell us your business name and we''ll check it for you.'
    when 'Page restricted' then 'Some features can be limited for a while after unusual activity. Most limits lift on their own within 24 hours.'
    when 'Forgot password' then 'You can reset it right away: on the sign-in screen tap "Forgot password?" and we''ll email you a link.'
    when 'Change email' then 'For your safety, an agent will confirm it''s really you before changing the email on your account.'
    when 'Lost phone or number' then 'No problem. An agent will confirm it''s you and turn off two-step login so you can sign in again.'
    when 'Account hacked' then 'Please change your password now in ☰ → Settings and turn on two-step login. An agent will review recent changes on your account.'
    when 'Posting problem' then 'Tip: videos can be up to 15 seconds and stories up to 30 seconds. A stronger connection or reopening the app often fixes stuck uploads.'
    when 'Business details' then 'You can change most details yourself under My business → Edit profile.'
    when 'Report a problem' then 'Thank you for letting us know. Our team reviews every report.'
    else 'Thanks for reaching out to Goozio support.'
  end;
  insert into public.support_messages (user_id, sender, from_staff, auto, body)
  values (new.user_id, new.user_id, true, true,
    'Hi, I''m the Goozio assistant. ' || help || ' Please hold on, a live agent will join this chat shortly.');
  return new;
end $$;

create or replace trigger support_auto_reply after insert on public.support_messages
  for each row execute function public.support_auto_reply();

-- Inbox: the assistant's automatic answer doesn't count as a reply.
create or replace function public.support_threads() returns table (user_id uuid, label text, last_body text, last_at timestamptz, needs_reply boolean, topic text)
language sql stable security definer set search_path = public as $$
  select m.user_id,
    coalesce((select b.name from public.businesses b where b.owner_id = m.user_id order by b.created_at limit 1),
             nullif(u.raw_user_meta_data->>'name', ''), u.email, 'Member') as label,
    m.body, m.created_at, not m.from_staff,
    (select t.topic from public.support_messages t where t.user_id = m.user_id and t.topic is not null order by t.created_at desc limit 1)
  from (select distinct on (sm.user_id) sm.* from public.support_messages sm where not sm.auto order by sm.user_id, sm.created_at desc) m
  join auth.users u on u.id = m.user_id
  where public.is_support_admin()
  order by m.created_at desc
$$;
