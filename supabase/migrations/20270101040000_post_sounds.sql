-- "Use this sound": a video remembers the song it was made with.
alter table public.business_photos
  add column if not exists sound_id uuid references public.sounds(id) on delete set null,
  add column if not exists sound_title text check (sound_title is null or char_length(sound_title) <= 100);
-- The song's own cover picture (from the music file), shown on the spinning sound disc.
alter table public.business_photos add column if not exists sound_pic text check (sound_pic is null or char_length(sound_pic) <= 500);
alter table public.sounds add column if not exists pic_url text check (pic_url is null or char_length(pic_url) <= 500);
