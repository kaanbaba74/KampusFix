-- Sahip ve yazar istekten alınmaz, oturumdan yazılır; bu kolonlara yazma yetkisi de verilmez.
alter table public.requests alter column created_by set default auth.uid();
alter table public.request_comments alter column author_id set default auth.uid();

create policy requests_select_own_or_team on public.requests
for select to authenticated
using (
  created_by = (select auth.uid())
  or (select private.current_user_role()) in ('staff', 'admin')
);

-- Yalnızca öğrenci talep açar; talep her zaman kendi adına, yeni ve atanmamış başlar.
create policy requests_insert_own on public.requests
for insert to authenticated
with check (
  (select private.current_user_role()) = 'student'
  and created_by = (select auth.uid())
  and status = 'new'
  and assigned_to is null
);

create policy requests_update_team on public.requests
for update to authenticated
using ((select private.current_user_role()) in ('staff', 'admin'))
with check ((select private.current_user_role()) in ('staff', 'admin'));

-- DELETE politikası bilerek yok: talep silinmez, kapatılır.
grant select on table public.requests to authenticated;
grant insert (title, description, location, category, priority) on table public.requests to authenticated;
grant update (status, priority, assigned_to) on table public.requests to authenticated;

-- Politika yerine trigger: yalnızca atama değişince denetlenir. Atanan kişi sonradan personellikten çıksa da
-- talebin durumu güncellenebilir.
create function private.check_request_assignee()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.assigned_to is null or (tg_op = 'UPDATE' and new.assigned_to is not distinct from old.assigned_to) then
    return new;
  end if;
  if not exists (select 1 from public.profiles where id = new.assigned_to and role in ('staff', 'admin')) then
    raise exception 'talep yalnızca personele veya yöneticiye atanabilir' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

revoke all on function private.check_request_assignee() from public, anon, authenticated, service_role;

create trigger requests_check_assignee
before insert or update of assigned_to on public.requests
for each row execute function private.check_request_assignee();

create policy request_comments_select_own_request_or_team on public.request_comments
for select to authenticated
using (
  (select private.current_user_role()) in ('staff', 'admin')
  or exists (
    select 1 from public.requests
    where requests.id = request_comments.request_id and requests.created_by = (select auth.uid())
  )
);

create policy request_comments_insert_own_request_or_team on public.request_comments
for insert to authenticated
with check (
  author_id = (select auth.uid())
  and (
    (select private.current_user_role()) in ('staff', 'admin')
    or exists (
      select 1 from public.requests
      where requests.id = request_comments.request_id and requests.created_by = (select auth.uid())
    )
  )
);

-- UPDATE ve DELETE politikası bilerek yok: yorum düzenlenmez ve silinmez.
grant select on table public.request_comments to authenticated;
grant insert (request_id, body) on table public.request_comments to authenticated;
