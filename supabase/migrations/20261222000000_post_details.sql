-- Post details written on the New post page: title, location, link, who can view,
-- and whether people can comment or repost.
alter table public.business_photos add column if not exists title text
  check (title is null or char_length(title) <= 100);
alter table public.business_photos add column if not exists place text
  check (place is null or char_length(place) <= 160);
alter table public.business_photos add column if not exists link_url text
  check (link_url is null or (char_length(link_url) <= 500 and link_url ~* '^https?://'));
alter table public.business_photos add column if not exists audience text not null default 'everyone'
  check (audience in ('everyone', 'only_me'));
alter table public.business_photos add column if not exists allow_comments boolean not null default true;
alter table public.business_photos add column if not exists allow_reposts boolean not null default true;

-- "Only me" posts are seen only by the business owner and people they share post access with.
create or replace function public.post_visible(p_business uuid, p_audience text)
returns boolean language sql stable security definer set search_path = '' as $$
  select p_audience = 'everyone'
      or (auth.uid() is not null and public.can_manage(p_business, 'posts'));
$$;
revoke all on function public.post_visible(uuid, text) from public;
grant execute on function public.post_visible(uuid, text) to anon, authenticated;

alter policy "Photos are public" on public.business_photos
  using (public.business_visible(business_id) and public.post_visible(business_id, audience));

-- Comments and reposts follow the post's settings.
create or replace function public.post_allows(p_photo uuid, p_what text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.business_photos p
    where p.id = p_photo
      and public.post_visible(p.business_id, p.audience)
      and case p_what when 'comment' then p.allow_comments when 'repost' then p.allow_reposts else false end
  );
$$;
revoke all on function public.post_allows(uuid, text) from public;
grant execute on function public.post_allows(uuid, text) to anon, authenticated;

alter policy "People comment as themselves" on public.photo_comments
  with check ((select auth.uid()) = user_id and public.post_allows(photo_id, 'comment'));
alter policy "People repost as themselves" on public.photo_reposts
  with check ((select auth.uid()) = user_id and public.post_allows(photo_id, 'repost'));
