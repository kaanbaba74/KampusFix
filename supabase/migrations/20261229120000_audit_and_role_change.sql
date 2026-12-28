-- Denetim kaydını yalnızca admin okur. İstemcinin ekleme, değiştirme ve silme yetkisi yok; kayıtları trigger yazar.
create policy audit_log_select_admin on public.audit_log
for select to authenticated
using ((select private.current_user_role()) = 'admin');

grant select on table public.audit_log to authenticated;

-- security definer: personelin audit_log'a yazma yetkisi yoktur. Bütün alanlar burada belirlenir, istekten alınmaz.
create function private.log_request_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_log (actor_id, action, record_id, details)
  select auth.uid(), change.action, new.id, jsonb_build_object('from', change.old_value, 'to', change.new_value)
  from (values
    ('request.status_changed', old.status::text, new.status::text),
    ('request.priority_changed', old.priority::text, new.priority::text),
    ('request.assignee_changed', old.assigned_to::text, new.assigned_to::text)
  ) as change (action, old_value, new_value)
  where change.old_value is distinct from change.new_value;
  return null;
end;
$$;

create trigger requests_log_change
after update on public.requests
for each row execute function private.log_request_change();

-- İşlemi yapan, change_user_role() içinde ayarlanır. SQL Editor'den yapılan değişiklik de kaydedilir, kişi alanı boş kalır.
create function private.log_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.audit_log (actor_id, action, record_id, details)
  values (
    nullif(current_setting('kampusfix.actor_id', true), '')::uuid,
    'profile.role_changed',
    new.id,
    jsonb_build_object('from', old.role, 'to', new.role)
  );
  return null;
end;
$$;

create trigger profiles_log_role_change
after update of role on public.profiles
for each row when (old.role is distinct from new.role)
execute function private.log_role_change();

revoke all on function private.log_request_change(), private.log_role_change()
  from public, anon, authenticated, service_role;

-- Rol değiştirmenin tek yolu; yalnızca sunucu anahtarıyla çağrılır. actor_id'yi sunucu oturumdan verir,
-- admin olduğu burada yeniden denetlenir.
create function public.change_user_role(actor_id uuid, target_id uuid, new_role public.user_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if actor_id is null or target_id is null or new_role is null then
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

  perform set_config('kampusfix.actor_id', actor_id::text, true);
  update public.profiles set role = new_role where id = target_id;
  if not found then
    raise exception 'kullanıcı bulunamadı' using errcode = 'no_data_found';
  end if;
end;
$$;

revoke all on function public.change_user_role(uuid, uuid, public.user_role) from public, anon, authenticated, service_role;
grant execute on function public.change_user_role(uuid, uuid, public.user_role) to service_role;
