-- Neden yeni migration: önceki dosyalar uygulanmış durumda ve uygulama içi bildirim yok. Bu paket yalnızca ekler: bildirim
-- tablosu, erişim kuralları ve bildirimi yazan trigger. Var olan tablo, yetki ve politika değişmez, veri silinmez.

create type public.notification_kind as enum ('request_status_changed', 'request_assigned');

-- Talebin başlığı burada tekrarlanmaz; okunurken requests tablosundan, onun kendi kuralıyla gelir.
-- İşlemi yapan kişi bilerek yazılmaz: öğrenci personeli ayırt edemez.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  request_id uuid not null references public.requests (id) on delete cascade,
  new_status public.request_status,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  check ((kind = 'request_status_changed') = (new_status is not null))
);

create index notifications_recipient_id_created_at_idx on public.notifications (recipient_id, created_at desc);
create index notifications_unread_idx on public.notifications (recipient_id) where not is_read;

alter table public.notifications enable row level security;
revoke all on table public.notifications from public, anon, authenticated, service_role;

-- Atama bildirimini yalnızca çalışan görür: personellikten çıkan kişiye eski atamaları gösterilmez.
create policy notifications_select_own on public.notifications
for select to authenticated
using (
  recipient_id = (select auth.uid())
  and (kind <> 'request_assigned' or (select private.current_user_role()) in ('staff', 'admin'))
);

create policy notifications_update_own on public.notifications
for update to authenticated
using (recipient_id = (select auth.uid()))
with check (recipient_id = (select auth.uid()));

-- INSERT ve DELETE politikası bilerek yok: bildirimi yalnızca aşağıdaki trigger yazar. Sunucu anahtarına da yetki verilmez.
-- Kolon yetkisi: kullanıcı yalnızca okundu bilgisini değiştirir.
grant select on table public.notifications to authenticated;
grant update (is_read) on table public.notifications to authenticated;

-- security definer: işlemi yapan personelin bildirim ekleme yetkisi yoktur. Alıcı istekten değil talebin kendisinden alınır.
-- Kişi kendi işlemi için bildirim almaz. SQL Editor'den yapılan değişiklikte işlemi yapan bilinmez, bildirim yazılır.
create function private.notify_request_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notifications (recipient_id, kind, request_id, new_status)
  select change.recipient_id, change.kind, new.id, change.new_status
  from (values
    (new.created_by, 'request_status_changed'::public.notification_kind, new.status, new.status is distinct from old.status),
    (new.assigned_to, 'request_assigned', null, new.assigned_to is distinct from old.assigned_to)
  ) as change (recipient_id, kind, new_status, happened)
  where change.happened and change.recipient_id is not null and change.recipient_id is distinct from auth.uid();
  return null;
end;
$$;

revoke all on function private.notify_request_change() from public, anon, authenticated, service_role;

create trigger requests_notify_change
after update on public.requests
for each row when (old.status is distinct from new.status or old.assigned_to is distinct from new.assigned_to)
execute function private.notify_request_change();
