-- Help & support, part 2: the Goozio assistant (guided help in the app) hands people to a
-- live agent or an appeal. This adds what the hand-off carries and the "please hold" reply.
alter table public.support_messages add column if not exists auto boolean not null default false;
-- The account the question is about (their own email, or another account they typed).
alter table public.support_messages add column if not exists about_email text check (char_length(about_email) <= 254);
-- Answers picked in the assistant (e.g. "When: this week · Broke rules: no").
alter table public.support_messages add column if not exists details text check (char_length(details) <= 500);
-- 'appeal' = a disabled/restricted page appeal with a photo of their ID in file_path.
alter table public.support_messages add column if not exists kind text not null default 'message' check (kind in ('message', 'appeal'));
alter table public.support_messages add column if not exists file_path text check (char_length(file_path) <= 300);

-- Private bucket for ID photos sent with appeals: one folder per member; staff can read all.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('support-files', 'support-files', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
on conflict (id) do nothing;
create policy support_files_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'support-files' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy support_files_read on storage.objects for select to authenticated
  using (bucket_id = 'support-files' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_support_admin())));

-- "Please hold" answer when someone is handed to a live agent (or sends an appeal).
create or replace function public.support_auto_reply() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.from_staff then return new; end if;
  if new.topic is null and new.kind = 'message' and exists (
    select 1 from public.support_messages m
    where m.user_id = new.user_id and m.from_staff and m.created_at > now() - interval '2 hours'
  ) then return new; end if;
  insert into public.support_messages (user_id, sender, from_staff, auto, body)
  values (new.user_id, new.user_id, true, true,
    case when new.kind = 'appeal'
      then 'Thanks, we got your appeal and your ID. Our team will review it and reply in this chat. Please hold on.'
      else 'Thanks. You''re now in line for a live agent. Please hold on, an agent will join this chat shortly.'
    end);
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
