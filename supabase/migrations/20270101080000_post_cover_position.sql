-- Where a post's picture sits inside its grid tile (Edit cover), in percent.
alter table public.business_photos
  add column if not exists cover_x smallint not null default 50 check (cover_x between 0 and 100),
  add column if not exists cover_y smallint not null default 50 check (cover_y between 0 and 100);
