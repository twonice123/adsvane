-- 3-minute videos (compressed to about 10 MB a minute) need room up to 50 MB.
update storage.buckets set file_size_limit = 52428800 where id = 'business-photos';
