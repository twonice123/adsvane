-- Closing an account: 'infinity' ban broke Supabase Auth sign-up lookups, and the
-- email identity kept the old address, so the email couldn't be used again.
create or replace function public.close_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
declare closed text;
begin
  if uid is null then raise exception 'Please log in first.' using errcode = '28000'; end if;
  closed := 'closed-' || uid::text || '@closed.invalid';
  update public.customers
     set user_id = null, first_name = 'Former member', email = 'closed-' || id::text || '@closed.invalid', zip = null, email_opt_in = false
   where user_id = uid;
  update auth.users
     set email = closed, banned_until = '2999-01-01 00:00:00+00', raw_user_meta_data = '{}'::jsonb, phone = null
   where id = uid;
  update auth.identities
     set identity_data = jsonb_set(coalesce(identity_data, '{}'::jsonb), '{email}', to_jsonb(closed))
   where user_id = uid and provider = 'email';
end $$;
revoke all on function public.close_my_account() from public, anon;
grant execute on function public.close_my_account() to authenticated;
