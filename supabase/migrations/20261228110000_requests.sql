create table public.requests (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 5 and 120 and title !~ '^\s|\s$'),
  description text not null check (char_length(description) between 10 and 2000 and description !~ '^\s|\s$'),
  location text not null check (char_length(location) between 2 and 120 and location !~ '^\s|\s$'),
  category public.request_category not null,
  priority public.request_priority not null default 'normal',
  status public.request_status not null default 'new',
  -- Hesap silinince talep kalır, kişiyle bağı kopar.
  created_by uuid references public.profiles (id) on delete set null,
  assigned_to uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Politika yok: varsayılan reddet. İzin veren politikalar Faz 6'da.
alter table public.requests enable row level security;
revoke all on table public.requests from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.requests to service_role;

create trigger requests_set_updated_at
before update on public.requests
for each row execute function public.set_updated_at();

-- "Taleplerim", personel listesi, durum filtresi ve "bana atananlar"; hepsi yeniden eskiye sıralı.
create index requests_created_by_created_at_idx on public.requests (created_by, created_at desc);
create index requests_created_at_idx on public.requests (created_at desc);
create index requests_status_created_at_idx on public.requests (status, created_at desc);
create index requests_assigned_to_created_at_idx on public.requests (assigned_to, created_at desc)
  where assigned_to is not null;
