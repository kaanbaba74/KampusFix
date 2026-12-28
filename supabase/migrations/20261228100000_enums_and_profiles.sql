-- Değerler src/lib/db-enums.ts ile aynı olmalı; tests/db/profiles.test.ts bunu denetler.
create type public.user_role as enum ('student', 'staff', 'admin');
create type public.request_category as enum ('electrical', 'plumbing', 'furniture', 'internet', 'cleaning', 'other');
create type public.request_priority as enum ('low', 'normal', 'high');
create type public.request_status as enum ('new', 'progress', 'resolved', 'closed');

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_updated_at() from public, anon, authenticated, service_role;

-- E-posta burada tekrarlanmaz; auth.users içinde durur.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) between 2 and 100 and full_name !~ '^\s|\s$'),
  role public.user_role not null default 'student',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Politika yok: varsayılan reddet. İzin veren politikalar Faz 6'da.
alter table public.profiles enable row level security;
revoke all on table public.profiles from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.profiles to service_role;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();
