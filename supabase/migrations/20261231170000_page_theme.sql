-- Page colors a business picks for its own page (lib/theme.ts); null = Goozio look.
alter table public.businesses add column if not exists theme jsonb;
