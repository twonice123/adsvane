-- "Use this sound": a video remembers the song it was made with.
alter table public.business_photos
  add column if not exists sound_id uuid references public.sounds(id) on delete set null,
  add column if not exists sound_title text check (sound_title is null or char_length(sound_title) <= 100);
