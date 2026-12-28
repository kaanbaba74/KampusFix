-- Data API yalnızca public şemasını açar; politikaların kullandığı yardımcılar dışarıdan çağrılamaz.
create schema private;
revoke all on schema private from public, anon, authenticated, service_role;
grant usage on schema private to authenticated;

-- Rol token'dan değil tablodan okunur; alınan rol hemen geçersiz olur. Profili olmayan için null döner.
-- security definer: profiles politikası bu fonksiyonu çağırır; RLS'ye tabi olsaydı kendini sonsuza kadar çağırırdı.
create function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

revoke all on function private.current_user_role() from public, anon, authenticated, service_role;
grant execute on function private.current_user_role() to authenticated;

-- Öğrenci kendini, personel ayrıca çalışanları (atama için), admin herkesi görür.
create policy profiles_select_own_or_by_role on public.profiles
for select to authenticated
using (
  id = (select auth.uid())
  or (select private.current_user_role()) = 'admin'
  or ((select private.current_user_role()) = 'staff' and role in ('staff', 'admin'))
);

create policy profiles_update_own on public.profiles
for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

-- INSERT ve DELETE politikası bilerek yok: profili kayıt trigger'ı açar, hesap silinince kendiliğinden silinir.
-- Kolon yetkisi: rol dahil başka hiçbir alan güncellenemez.
grant select on table public.profiles to authenticated;
grant update (full_name) on table public.profiles to authenticated;

-- Sunucu anahtarı da rolü doğrudan yazamaz.
revoke insert, update, delete on table public.profiles from service_role;
