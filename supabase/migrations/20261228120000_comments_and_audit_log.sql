-- Yorum düzenleme kapsamda olmadığı için updated_at yok.
create table public.request_comments (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(body) between 1 and 1000 and body !~ '^\s|\s$'),
  created_at timestamptz not null default now()
);

create index request_comments_request_id_created_at_idx on public.request_comments (request_id, created_at);

-- Yalnızca eklenir. record_id bilerek foreign key değil: kayıt silinse de geçmişi kalır.
-- details yalnızca değişen alanları taşır; ad, e-posta veya talep metni yazılmaz.
create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null check (action ~ '^[a-z_]+\.[a-z_]+$' and char_length(action) <= 60),
  record_id uuid not null,
  details jsonb not null default '{}' check (jsonb_typeof(details) = 'object' and octet_length(details::text) <= 2000),
  created_at timestamptz not null default now()
);

create index audit_log_record_id_created_at_idx on public.audit_log (record_id, created_at desc);

-- Politika yok: varsayılan reddet. İzin veren politikalar Faz 6'da.
alter table public.request_comments enable row level security;
alter table public.audit_log enable row level security;
revoke all on table public.request_comments, public.audit_log from public, anon, authenticated, service_role;
revoke all on sequence public.audit_log_id_seq from public, anon, authenticated, service_role;
grant select, insert, update, delete on table public.request_comments to service_role;
grant select, insert on table public.audit_log to service_role;
