-- Neden yeni migration: önceki dosyalar uygulanmış durumda. assigned_to kullanıcı oturumuyla okunamadığı için personel
-- atanan kişiyi göremez ve ona göre süzemez; bunu rol denetimi içindeki iki fonksiyon verir. Yeni süzgeçlerin indeksleri
-- de burada. Var olan yetkiler, politikalar ve öğrencinin gördüğü geçmiş değişmez, veri silinmez.

create index requests_category_created_at_idx on public.requests (category, created_at desc);
create index requests_priority_created_at_idx on public.requests (priority, created_at desc);
create index requests_unassigned_created_at_idx on public.requests (created_at desc) where assigned_to is null;

-- Personelin talep listesi, yeniden eskiye. Boş süzgeç uygulanmaz. Personel ve yönetici dışındakine boş döner.
-- assignee_kind: self (soran kişi), team (başkası), boş (atanmamış). Ad: personele yalnızca çalışanların adı.
-- security definer RLS'yi atlar; rol denetimi bu yüzden fonksiyonun içindedir.
-- force_custom_plan: boş süzgeçler plandan düşer, her süzgeç kendi indeksini kullanabilir.
create function public.get_team_requests(
  only_status public.request_status,
  only_category public.request_category,
  only_priority public.request_priority,
  only_assignee uuid,
  only_unassigned boolean,
  skip_rows integer,
  take_rows integer
)
returns table (
  id uuid, title text, location text, category public.request_category, priority public.request_priority,
  status public.request_status, created_at timestamptz, updated_at timestamptz, assignee_kind text, assignee_name text
)
language plpgsql
stable
security definer
set search_path = ''
set plan_cache_mode = 'force_custom_plan'
as $$
#variable_conflict use_column
declare
  viewer_id uuid := auth.uid();
  viewer_role public.user_role := private.current_user_role();
begin
  if viewer_role in ('staff', 'admin') then
    return query
    select r.id, r.title, r.location, r.category, r.priority, r.status, r.created_at, r.updated_at,
      case when r.assigned_to = viewer_id then 'self' when r.assigned_to is not null then 'team' end,
      case when viewer_role = 'admin' or p.role in ('staff', 'admin') then p.full_name end
    from public.requests r
    left join public.profiles p on p.id = r.assigned_to
    where (only_status is null or r.status = only_status)
      and (only_category is null or r.category = only_category)
      and (only_priority is null or r.priority = only_priority)
      and (only_assignee is null or r.assigned_to = only_assignee)
      and (only_unassigned is not true or r.assigned_to is null)
    order by r.created_at desc, r.id desc
    offset greatest(skip_rows, 0)
    limit least(greatest(take_rows, 0), 51);
  end if;
end;
$$;

-- Talebin atandığı kişi; atanmamışsa alanlar boş gelir. Personel ve yönetici dışındakine satır dönmez.
create function public.get_request_assignee(for_request uuid)
returns table (assignee_id uuid, assignee_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select r.assigned_to, case when viewer.role = 'admin' or p.role in ('staff', 'admin') then p.full_name end
  from (select private.current_user_role() as role) viewer
  join public.requests r on r.id = for_request and viewer.role in ('staff', 'admin')
  left join public.profiles p on p.id = r.assigned_to;
$$;

revoke all on function
  public.get_team_requests(
    public.request_status, public.request_category, public.request_priority, uuid, boolean, integer, integer
  ),
  public.get_request_assignee(uuid)
  from public, anon, authenticated, service_role;
grant execute on function
  public.get_team_requests(
    public.request_status, public.request_category, public.request_priority, uuid, boolean, integer, integer
  ),
  public.get_request_assignee(uuid)
  to authenticated;
