-- Locations anywhere in the world: one full address text, country, and no US-only state rule.
alter table public.businesses add column if not exists address text check (address is null or char_length(address) <= 300);
alter table public.businesses add column if not exists country text check (country is null or char_length(country) <= 2);
alter table public.businesses drop constraint if exists businesses_state_check;
alter table public.businesses add constraint businesses_state_check check (char_length(state) <= 60);
alter table public.businesses alter column city set default '';
alter table public.businesses alter column state set default '';
