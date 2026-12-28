-- Formun gönderim numarası: aynı form iki kez gönderilirse ikinci kayıt açılmaz. Eski talepte boştur.
alter table public.requests add column submission_id uuid;
create unique index requests_created_by_submission_id_key on public.requests (created_by, submission_id);
grant insert (submission_id) on table public.requests to authenticated;

-- Öğrenci kendi oturumuyla uygulamayı atlayıp Data API'ye doğrudan yazabilir; bu yüzden üst sınır burada da var.
-- AFTER: tekrar gönderim önce benzersizlik hatası alır, sınır hatası almaz.
create function private.check_daily_request_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Sunucu anahtarı ve bakım işlemleri sınıra girmez.
  if new.created_by is distinct from (select auth.uid()) or new.created_by is null then
    return null;
  end if;
  -- Aynı anda gelen istekler sırayla sayılır.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.created_by::text, 0));
  if (
    select count(*) from public.requests
    where created_by = new.created_by and created_at > now() - interval '24 hours'
  ) > 20 then
    -- PostgREST bu kodu HTTP 429 olarak döndürür.
    raise exception 'günlük talep sınırı doldu' using errcode = 'PT429';
  end if;
  return null;
end;
$$;

revoke all on function private.check_daily_request_limit() from public, anon, authenticated, service_role;

create trigger requests_check_daily_limit
after insert on public.requests
for each row execute function private.check_daily_request_limit();
