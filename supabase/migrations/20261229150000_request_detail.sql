-- Neden yeni migration: önceki dosyalar uygulanmış durumda ve şunlar eksik: durum geçişi denetimi, kapalı talebe yorum
-- kuralı, yorumda çift gönderim koruması ve öğrenciye personelin kimliğini göstermeyen okuma. Veri silinmez.

-- Durum geçişleri. Aynı liste src/features/requests/status-transitions.ts içinde; test ikisini karşılaştırır.
create table private.request_status_transitions (
  from_status public.request_status not null,
  to_status public.request_status not null,
  primary key (from_status, to_status),
  check (from_status <> to_status)
);
-- Politika ve yetki bilerek yok: yalnızca aşağıdaki trigger okur.
alter table private.request_status_transitions enable row level security;
revoke all on table private.request_status_transitions from public, anon, authenticated, service_role;

insert into private.request_status_transitions (from_status, to_status) values
  ('new', 'progress'),
  ('new', 'closed'),
  ('progress', 'resolved'),
  ('progress', 'closed'),
  ('resolved', 'progress'),
  ('resolved', 'closed'),
  ('closed', 'progress');

-- Kimin değiştirebileceğine requests_update_team politikası, hangi geçişin olacağına bu trigger karar verir.
-- Sunucu anahtarı ve SQL Editor için de geçerlidir. security definer: kullanıcının geçiş tablosuna yetkisi yok.
create function private.check_request_status_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from private.request_status_transitions
    where from_status = old.status and to_status = new.status
  ) then
    raise exception 'bu durum geçişine izin verilmiyor' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger requests_check_status_transition
before update of status on public.requests
for each row when (old.status is distinct from new.status)
execute function private.check_request_status_transition();

-- Formun gönderim numarası: aynı yorum iki kez kaydedilmez. İndeks, yazarın yorumlarını saymaya da yarar.
alter table public.request_comments add column submission_id uuid;
create unique index request_comments_author_id_submission_id_key on public.request_comments (author_id, submission_id);
grant insert (submission_id) on table public.request_comments to authenticated;

-- Kapalı talebe kimse yorum yazamaz; öğrenci 24 saatte en çok 100 yorum yazar.
-- AFTER: önce RLS ve benzersizlik denetlenir. Böylece başkasının talebinin kapalı olduğu anlaşılmaz ve talep
-- kapandıktan sonra gelen tekrar gönderim, zaten kaydedilmiş yorum için "kapalı" hatası almaz.
create function private.check_new_comment()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status public.request_status;
begin
  -- for share: aynı anda gelen kapatma işlemi yorumun bitmesini bekler.
  select status into current_status from public.requests where id = new.request_id for share;
  if current_status = 'closed' then
    -- PostgREST bu kodu HTTP 409 olarak döndürür.
    raise exception 'kapalı talebe yorum yazılamaz' using errcode = 'PT409';
  end if;

  if new.author_id = auth.uid() and private.current_user_role() = 'student' then
    -- Aynı anda gelen yorumlar sırayla sayılır.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.author_id::text, 1));
    if (
      select count(*) from public.request_comments
      where author_id = new.author_id and created_at > now() - interval '24 hours'
    ) > 100 then
      raise exception 'günlük yorum sınırı doldu' using errcode = 'PT429';
    end if;
  end if;
  return null;
end;
$$;

create trigger request_comments_check_new
after insert on public.request_comments
for each row execute function private.check_new_comment();

revoke all on function private.check_request_status_transition(), private.check_new_comment()
  from public, anon, authenticated, service_role;

-- Personelin kimlik numarası öğrenciye görünmesin diye author_id ve assigned_to okunamaz. Kolon yetkisi role göre
-- ayrılamadığı için bu personel oturumunda da geçerlidir; gereken bilgi aşağıdaki fonksiyonlardan gelir.
revoke select on table public.request_comments from authenticated;
grant select (id, request_id, body, submission_id, created_at) on table public.request_comments to authenticated;
revoke select on table public.requests from authenticated;
grant select (
  id, title, description, location, category, priority, status, created_by, submission_id, photo_id, created_at, updated_at
) on table public.requests to authenticated;

-- Yeniden eskiye yorumlar. author_kind: self (soran kişi), owner (talebin sahibi), team (ekip), unknown (hesabı silinmiş).
-- Ad: öğrenciye hiç verilmez, personele yalnızca çalışanların adı, yöneticiye herkesin adı.
-- security definer RLS'yi atlar; talebi görme kuralı bu yüzden sorgunun içindedir.
create function public.get_request_comments(for_request uuid, skip_rows integer, take_rows integer)
returns table (id uuid, body text, created_at timestamptz, author_kind text, author_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.body, c.created_at,
    case
      when c.author_id = auth.uid() then 'self'
      when c.author_id = r.created_by then 'owner'
      when c.author_id is null and viewer.role in ('staff', 'admin') then 'unknown'
      else 'team'
    end,
    case
      when viewer.role = 'admin' or (viewer.role = 'staff' and p.role in ('staff', 'admin')) then p.full_name
    end
  from (select private.current_user_role() as role) viewer
  join public.requests r
    on r.id = for_request and (r.created_by = auth.uid() or viewer.role in ('staff', 'admin'))
  join public.request_comments c on c.request_id = r.id
  left join public.profiles p on p.id = c.author_id
  order by c.created_at desc, c.id desc
  offset greatest(skip_rows, 0)
  limit least(greatest(take_rows, 0), 51);
$$;

-- Yeniden eskiye değişiklikler. audit_log tablosunu yine yalnızca yönetici okur; diğerleri buradan yalnızca durum
-- değişikliklerini, kişi adı olmadan alır. Yöneticiye öncelik, atama ve kişi adı da gelir; atamada değer kişinin adıdır,
-- adı yoksa veya hesabı silinmişse boş metindir.
create function public.get_request_history(for_request uuid, skip_rows integer, take_rows integer)
returns table (
  changed_at timestamptz, action text, old_value text, new_value text, actor_kind text, actor_name text
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.created_at, a.action, change.old_value, change.new_value,
    case
      when a.actor_id = auth.uid() then 'self'
      when a.actor_id is null and viewer.role in ('staff', 'admin') then 'unknown'
      else 'team'
    end,
    case when viewer.role = 'admin' then actor.full_name end
  from (select private.current_user_role() as role) viewer
  join public.requests r
    on r.id = for_request and (r.created_by = auth.uid() or viewer.role in ('staff', 'admin'))
  join public.audit_log a
    on a.record_id = r.id
    and (
      a.action = 'request.status_changed'
      or (viewer.role = 'admin' and a.action in ('request.priority_changed', 'request.assignee_changed'))
    )
  left join public.profiles actor on actor.id = a.actor_id
  cross join lateral (
    select
      case
        when a.action = 'request.assignee_changed' and a.details ->> 'from' is not null
          then coalesce((select p.full_name from public.profiles p where p.id = (a.details ->> 'from')::uuid), '')
        else a.details ->> 'from'
      end as old_value,
      case
        when a.action = 'request.assignee_changed' and a.details ->> 'to' is not null
          then coalesce((select p.full_name from public.profiles p where p.id = (a.details ->> 'to')::uuid), '')
        else a.details ->> 'to'
      end as new_value
  ) change
  order by a.created_at desc, a.id desc
  offset greatest(skip_rows, 0)
  limit least(greatest(take_rows, 0), 51);
$$;

revoke all on function
  public.get_request_comments(uuid, integer, integer),
  public.get_request_history(uuid, integer, integer)
  from public, anon, authenticated, service_role;
grant execute on function
  public.get_request_comments(uuid, integer, integer),
  public.get_request_history(uuid, integer, integer)
  to authenticated;
