-- Rol sabit yazılır; kayıt isteğindeki raw_user_meta_data istemciden geldiği için hiç okunmaz.
-- auth.users'a yazan Supabase rolünün profiles yetkisi yoktur; security definer bu yüzden gerekli.
create function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, role)
  values (new.id, 'student')
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function public.create_profile_for_new_user() from public, anon, authenticated, service_role;

create trigger create_profile_after_signup
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

-- Trigger'dan önce açılmış hesaplar
insert into public.profiles (id, role)
select id, 'student' from auth.users
on conflict (id) do nothing;
