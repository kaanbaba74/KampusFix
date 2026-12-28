-- Neden yeni migration: önceki dosyalar uygulanmış durumda ve yönetim ekranları için şunlar eksik: e-postasıyla birlikte
-- sayfalı kullanıcı listesi, rol değiştirmede çakışma koruması ve denetim kaydını adlarla, süzgeçli okuma.
-- change_user_role() yeni bir bilgi aldığı için eskisi kaldırılıp yenisi yazılır; uygulamada henüz bir ekrana bağlı değildi.
-- Tablo yetkileri, politikalar ve öğrencinin gördüğü geçmiş değişmez, veri silinmez.

create index profiles_created_at_idx on public.profiles (created_at desc);
create index profiles_role_created_at_idx on public.profiles (role, created_at desc);
create index audit_log_created_at_idx on public.audit_log (created_at desc);
create index audit_log_action_created_at_idx on public.audit_log (action, created_at desc);
create index audit_log_actor_id_created_at_idx on public.audit_log (actor_id, created_at desc);

-- Kullanıcılar, yeni kayıttan eskiye. Boş süzgeç uygulanmaz. Yönetici dışındakine boş döner.
-- E-posta gerekli: adı kişi kendisi yazar, yetki verilecek kişiyi ayıran doğrulanmış bilgi e-postadır.
-- security definer: auth.users kullanıcı oturumuna kapalıdır; rol denetimi bu yüzden fonksiyonun içindedir.
create function public.get_users(only_id uuid, only_role public.user_role, skip_rows integer, take_rows integer)
returns table (
  id uuid, full_name text, email text, email_confirmed boolean, role public.user_role, created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
set plan_cache_mode = 'force_custom_plan'
as $$
#variable_conflict use_column
begin
  if private.current_user_role() = 'admin' then
    return query
    select p.id, p.full_name, u.email::text, u.email_confirmed_at is not null, p.role, p.created_at
    from public.profiles p
    join auth.users u on u.id = p.id
    where (only_id is null or p.id = only_id) and (only_role is null or p.role = only_role)
    order by p.created_at desc, p.id desc
    offset greatest(skip_rows, 0)
    limit least(greatest(take_rows, 0), 51);
  end if;
end;
$$;

-- Denetim kaydı, yeniden eskiye. Tarihler Türkiye saatine göredir, son gün dahildir.
-- security definer değil: satırları audit_log politikası süzer, yönetici dışındakine boş döner.
-- target_name: talebin başlığı veya rolü değişen kişinin adı; kayıtta tutulmaz, okunurken bulunur. target_exists: kayıt duruyor mu.
-- Atamada eski ve yeni değer kişinin adıdır; adı yoksa veya hesabı silinmişse boş metindir.
create function public.get_audit_log(
  only_action text, only_actor uuid, from_day date, to_day date, skip_rows integer, take_rows integer
)
returns table (
  id bigint, created_at timestamptz, action text, record_id uuid, target_name text, target_exists boolean,
  old_value text, new_value text, actor_id uuid, actor_name text
)
language plpgsql
stable
set search_path = ''
set plan_cache_mode = 'force_custom_plan'
as $$
#variable_conflict use_column
begin
  return query
  select a.id, a.created_at, a.action, a.record_id, coalesce(r.title, target.full_name),
    coalesce(r.id, target.id) is not null,
    case when a.action = 'request.assignee_changed' and a.details ->> 'from' is not null
      then coalesce((select p.full_name from public.profiles p where p.id = (a.details ->> 'from')::uuid), '') else a.details ->> 'from' end,
    case when a.action = 'request.assignee_changed' and a.details ->> 'to' is not null
      then coalesce((select p.full_name from public.profiles p where p.id = (a.details ->> 'to')::uuid), '') else a.details ->> 'to' end,
    a.actor_id, actor.full_name
  from (
    select l.* from public.audit_log l
    where (only_action is null or l.action = only_action)
      and (only_actor is null or l.actor_id = only_actor)
      and (from_day is null or l.created_at >= (from_day::timestamp at time zone 'Europe/Istanbul'))
      and (to_day is null or l.created_at < ((to_day + 1)::timestamp at time zone 'Europe/Istanbul'))
    order by l.created_at desc, l.id desc
    offset greatest(skip_rows, 0)
    limit least(greatest(take_rows, 0), 51)
  ) a
  left join public.profiles actor on actor.id = a.actor_id
  left join public.requests r on r.id = a.record_id and a.action like 'request.%'
  left join public.profiles target on target.id = a.record_id and a.action = 'profile.role_changed'
  order by a.created_at desc, a.id desc;
end;
$$;

revoke all on function
  public.get_users(uuid, public.user_role, integer, integer),
  public.get_audit_log(text, uuid, date, date, integer, integer)
  from public, anon, authenticated, service_role;
grant execute on function
  public.get_users(uuid, public.user_role, integer, integer),
  public.get_audit_log(text, uuid, date, date, integer, integer)
  to authenticated;

-- expected_role: yöneticinin ekranda gördüğü rol. Bu arada değiştiyse üzerine yazılmaz.
drop function public.change_user_role(uuid, uuid, public.user_role);
create function public.change_user_role(
  actor_id uuid, target_id uuid, expected_role public.user_role, new_role public.user_role
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_role_value public.user_role;
begin
  if actor_id is null or target_id is null or expected_role is null or new_role is null then
    raise exception 'eksik bilgi' using errcode = 'invalid_parameter_value';
  end if;

  -- İki admin aynı anda birbirinin yetkisini alırsa biri bekler ve reddedilir; sistem adminsiz kalmaz.
  perform 1 from public.profiles where id in (actor_id, target_id) order by id for update;

  if not exists (select 1 from public.profiles where id = actor_id and role = 'admin') then
    raise exception 'rolü yalnızca admin değiştirebilir' using errcode = 'insufficient_privilege';
  end if;
  if actor_id = target_id then
    raise exception 'admin kendi rolünü değiştiremez' using errcode = 'check_violation';
  end if;

  select role into current_role_value from public.profiles where id = target_id;
  if not found then
    raise exception 'kullanıcı bulunamadı' using errcode = 'no_data_found';
  end if;
  if current_role_value <> expected_role then
    raise exception 'rol bu arada değişti' using errcode = 'PT409';
  end if;
  -- Başkasının e-postasıyla açılmış ve onaylanmamış hesap yetki alamaz. Yetki geri almak serbesttir.
  if new_role <> 'student' and not exists (
    select 1 from auth.users where id = target_id and email_confirmed_at is not null
  ) then
    raise exception 'e-postası onaylanmamış hesaba yetki verilmez' using errcode = 'PT412';
  end if;

  perform set_config('kampusfix.actor_id', actor_id::text, true);
  update public.profiles set role = new_role where id = target_id;
end;
$$;

revoke all on function public.change_user_role(uuid, uuid, public.user_role, public.user_role)
  from public, anon, authenticated, service_role;
grant execute on function public.change_user_role(uuid, uuid, public.user_role, public.user_role) to service_role;
