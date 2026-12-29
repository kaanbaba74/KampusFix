-- Kapanan talebin fotoğrafı 90 gün sonra talepten ayrılır; dosyayı ve kaydını sunucu, sahipsiz fotoğraflarla birlikte siler.
-- Kapanış günü denetim kaydından okunur: updated_at, kapandıktan sonraki öncelik veya atama değişikliğiyle de ilerler.
-- Denetim kaydı olmayan veya yeniden açılan talebin fotoğrafına dokunulmaz.
create function public.release_expired_photos()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  released integer;
begin
  update public.requests r set photo_id = null
  where r.photo_id is not null
    and r.status = 'closed'
    and (
      select max(a.created_at) from public.audit_log a
      where a.record_id = r.id and a.action = 'request.status_changed'
    ) < now() - interval '90 days';
  get diagnostics released = row_count;
  return released;
end;
$$;

revoke all on function public.release_expired_photos() from public, anon, authenticated, service_role;
grant execute on function public.release_expired_photos() to service_role;
