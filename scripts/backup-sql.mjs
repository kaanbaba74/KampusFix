// Yedeğin okunduğu ve geri yazıldığı SQL. Betik (scripts/yedek.mjs) ve geri dönüş testi (tests/db/backup.test.ts) kullanır.
// Yapı (tablo, kural, yetki) yedeğe girmez: supabase/migrations klasöründen kurulur.

// Sıra, geri yazma sırasıdır.
export const tables = [
  "auth.users",
  "auth.identities",
  "public.profiles",
  "public.request_photos",
  "public.requests",
  "public.request_comments",
  "public.notifications",
  "public.audit_log",
];

/** Bütün tablolar tek sorguda okunur; böylece yedek tek bir ana aittir. */
export const backupSql = `select json_build_object(${tables
  .map((table) => `'${table}', (select coalesce(json_agg(t), '[]') from ${table} t)`)
  .join(", ")}) as yedek`;

/**
 * Yedeği boş bir veritabanına yazan SQL'i üretir. Hedefte kullanıcı varsa hiçbir şey yazmadan durur.
 * Tek işlemdir: yarıda kesilirse hiçbir satır kalmaz. Trigger'lar kapalıdır; yoksa profiller ve denetim kaydı ikinci kez oluşurdu.
 */
export function restoreSql(data) {
  const missing = tables.filter((table) => !Array.isArray(data?.[table]));
  if (missing.length > 0) throw new Error(`Yedekte eksik tablo: ${missing.join(", ")}`);
  const json = JSON.stringify(data);
  let tag = "yedek";
  while (json.includes(`$${tag}$`)) tag += "x";
  let outer = "geri";
  while (json.includes(`$${outer}$`)) outer += "x";
  return `do $${outer}$
declare
  yedek jsonb := $${tag}$${json}$${tag}$;
  tablo text;
  kolonlar text;
begin
  if exists (select 1 from auth.users) or exists (select 1 from public.profiles) or exists (select 1 from public.requests) then
    raise exception 'hedef veritabanı boş değil, hiçbir şey yazılmadı';
  end if;
  perform set_config('session_replication_role', 'replica', true);
  foreach tablo in array array[${tables.map((table) => `'${table}'`).join(", ")}] loop
    -- Veritabanının kendisinin hesapladığı kolonlar yazılmaz.
    select string_agg(quote_ident(attname), ', ' order by attnum) into kolonlar
    from pg_catalog.pg_attribute
    where attrelid = tablo::regclass and attnum > 0 and not attisdropped and attgenerated = '';
    execute format(
      'insert into %1$s (%2$s) overriding system value select %2$s from jsonb_populate_recordset(null::%1$s, $1)',
      tablo::regclass, kolonlar
    ) using yedek -> tablo;
  end loop;
  perform set_config('session_replication_role', 'origin', true);
  perform setval(pg_get_serial_sequence('public.audit_log', 'id'), coalesce(max(id), 1), max(id) is not null) from public.audit_log;
end;
$${outer}$;
`;
}
