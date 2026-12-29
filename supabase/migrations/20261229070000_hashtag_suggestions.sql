-- Hashtag suggestions while writing a post: tags other people used on Goozio,
-- trending (used in the last 7 days) and most used first. Counts only public posts.
create or replace function public.hashtag_suggestions(q text default '', lim int default 12)
returns table(tag text, posts bigint, recent bigint)
language sql stable security definer set search_path = public as $$
  with t as (
    select lower(m[1]) as tag, coalesce(p.post_id, p.id) as pid, p.created_at
    from business_photos p,
         regexp_matches(coalesce(p.title,'') || ' ' || coalesce(p.caption,'') || ' ' || coalesce(p.post_text,''),
                        '#([[:alnum:]_]{2,40})', 'g') m
    where not coalesce(p.hidden, false)
      and p.removed_at is null
      and coalesce(p.audience, 'everyone') <> 'only_me'
  )
  select tag, count(distinct pid) as posts,
         count(distinct pid) filter (where created_at > now() - interval '7 days') as recent
  from t
  where left(tag, char_length(lower(regexp_replace(coalesce(q,''), '[^[:alnum:]_]', '', 'g'))))
        = lower(regexp_replace(coalesce(q,''), '[^[:alnum:]_]', '', 'g'))
  group by tag
  order by count(distinct pid) filter (where created_at > now() - interval '7 days') * 3 + count(distinct pid) desc, tag
  limit least(greatest(coalesce(lim, 12), 1), 30);
$$;
revoke all on function public.hashtag_suggestions(text, int) from public;
grant execute on function public.hashtag_suggestions(text, int) to authenticated;
