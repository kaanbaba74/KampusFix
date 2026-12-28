-- Yüklenen fotoğrafın kaydı. Dosyadan önce açılır; böylece yarım kalan yüklemenin dosyası her zaman bulunabilir.
create table public.request_photos (
  -- Dosya adı buradan üretilir: <id>.webp
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references public.profiles (id) on delete set null,
  -- Gönderilen dosyanın özeti; tekrar gönderimin aynı fotoğrafla yapılıp yapılmadığını anlamak içindir.
  source_hash text not null check (source_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create index request_photos_owner_id_idx on public.request_photos (owner_id);
create index request_photos_created_at_idx on public.request_photos (created_at);

-- Politika bilerek yok: bu tabloya yalnızca sunucu anahtarı erişir.
alter table public.request_photos enable row level security;
revoke all on table public.request_photos from public, anon, authenticated, service_role;
grant select, insert, delete on table public.request_photos to service_role;

-- Bir fotoğraf en çok bir talebe bağlanır. Talebe bağlı fotoğrafın kaydı silinemez.
alter table public.requests add column photo_id uuid references public.request_photos (id) on delete restrict;
create unique index requests_photo_id_key on public.requests (photo_id);
grant insert (photo_id) on table public.requests to authenticated;

-- security definer: öğrencinin request_photos tablosuna erişimi yok. Yalnızca kendi yeni fotoğrafı için true döner.
-- 30 dakika, aşağıdaki 1 saatten kısa: temizlenmek üzere olan fotoğraf talebe bağlanamaz.
create function private.can_attach_photo(photo uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.request_photos
    where id = photo and owner_id = auth.uid() and created_at > now() - interval '30 minutes'
  );
$$;

revoke all on function private.can_attach_photo(uuid) from public, anon, authenticated, service_role;
grant execute on function private.can_attach_photo(uuid) to authenticated;

-- Önceki kural aynen durur, fotoğraf koşulu eklenir.
alter policy requests_insert_own on public.requests
with check (
  (select private.current_user_role()) = 'student'
  and created_by = (select auth.uid())
  and status = 'new'
  and assigned_to is null
  and (photo_id is null or private.can_attach_photo(photo_id))
);

-- Yarım kalan yüklemeler ve talebi silinmiş fotoğraflar. Dosyayı sunucu Storage API ile siler.
create function public.stale_request_photos()
returns setof uuid
language sql
stable
set search_path = ''
as $$
  select p.id from public.request_photos p
  where p.created_at < now() - interval '1 hour'
    and not exists (select 1 from public.requests r where r.photo_id = p.id)
  order by p.created_at
  limit 20;
$$;

revoke all on function public.stale_request_photos() from public, anon, authenticated, service_role;
grant execute on function public.stale_request_photos() to service_role;

-- Özel depo. Sunucu her fotoğrafı WebP olarak yeniden yazar; başka tür veya 3 MB üstü dosyayı depo da reddeder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('request-photos', 'request-photos', false, 3145728, array['image/webp']);

-- Talebi görebilen, fotoğrafını da görür: alt sorguya requests tablosunun kendi RLS kuralı uygulanır.
-- INSERT, UPDATE ve DELETE politikası bilerek yok: denetlenmemiş dosya kullanıcının oturumuyla yüklenemez.
create policy request_photos_select_with_request on storage.objects
for select to authenticated
using (
  bucket_id = 'request-photos'
  and exists (
    select 1 from public.requests r
    where r.photo_id = case
      when objects.name ~ '^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.webp$' then left(objects.name, 36)::uuid
    end
  )
);
