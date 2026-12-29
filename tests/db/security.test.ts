import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTestDb, inRollback, listMigrations } from "./test-db";

// Bütün tabloları kendisi bulur; sonradan eklenen bir tablo da kendiliğinden denetlenir.
describe("tüm tablolar", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  it("migration adları zaman damgalı ve benzersizdir", () => {
    const versions = listMigrations().map((file) => /^(\d{14})_[a-z0-9_]+\.sql$/.exec(file)?.[1]);
    expect(versions).not.toContain(undefined);
    expect(new Set(versions).size).toBe(versions.length);
  });

  it("RLS her tabloda açık", async () => {
    const { rows } = await db.query<{ name: string; rls: boolean }>(
      `select relname as name, relrowsecurity as rls from pg_class
       where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')`,
    );
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.filter((row) => !row.rls)).toEqual([]);
  });

  // Yeni bir yetki verildiğinde bu liste bilerek değiştirilmelidir.
  it.each([
    ["anon", []],
    [
      "service_role",
      [
        "execute public.change_user_role",
        "execute public.release_expired_photos",
        "execute public.stale_request_photos",
        "profiles SELECT",
        ...["requests", "request_comments"].flatMap((table) =>
          ["SELECT", "INSERT", "UPDATE", "DELETE"].map((privilege) => `${table} ${privilege}`),
        ),
        "audit_log SELECT",
        "audit_log INSERT",
        ...["SELECT", "INSERT", "DELETE"].map((privilege) => `request_photos ${privilege}`),
      ],
    ],
    [
      "authenticated",
      [
        "execute private.current_user_role",
        "execute private.can_attach_photo",
        "profiles SELECT",
        "profiles.full_name UPDATE",
        "execute public.get_request_comments",
        "execute public.get_request_history",
        "execute public.get_team_requests",
        "execute public.get_request_assignee",
        "execute public.get_users",
        "execute public.get_audit_log",
        // assigned_to ve author_id bilerek yok: öğrenci personelin kimlik numarasını göremez.
        ...[
          "id", "title", "description", "location", "category", "priority", "status",
          "created_by", "submission_id", "photo_id", "created_at", "updated_at",
        ].map((column) => `requests.${column} SELECT`),
        ...["title", "description", "location", "category", "priority", "submission_id", "photo_id"].map(
          (column) => `requests.${column} INSERT`,
        ),
        ...["status", "priority", "assigned_to"].map((column) => `requests.${column} UPDATE`),
        ...["id", "request_id", "body", "submission_id", "created_at"].map((column) => `request_comments.${column} SELECT`),
        ...["request_id", "body", "submission_id"].map((column) => `request_comments.${column} INSERT`),
        "audit_log SELECT",
        "notifications SELECT",
        "notifications.is_read UPDATE",
      ],
    ],
  ])("%s rolünün yetkileri tam olarak beklenenler", async (role, expected) => {
    const { rows } = await db.query<{ item: string }>(
      `select c.relname || ' ' || p.privilege as item
       from pg_class c
       cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) as p(privilege)
       where c.relnamespace in ('public'::regnamespace, 'private'::regnamespace) and c.relkind in ('r', 'p', 'v', 'm')
         and has_table_privilege($1, c.oid, p.privilege)
       union all
       select c.relname || '.' || a.attname || ' ' || p.privilege
       from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
       cross join unnest(array['SELECT','INSERT','UPDATE','REFERENCES']) as p(privilege)
       where c.relnamespace in ('public'::regnamespace, 'private'::regnamespace) and c.relkind in ('r', 'p', 'v', 'm')
         and has_column_privilege($1, c.oid, a.attnum, p.privilege) and not has_table_privilege($1, c.oid, p.privilege)
       union all
       select c.relname || ' ' || p.privilege
       from pg_class c cross join unnest(array['USAGE','SELECT','UPDATE']) as p(privilege)
       where c.relnamespace in ('public'::regnamespace, 'private'::regnamespace) and c.relkind = 'S'
         and has_sequence_privilege($1, c.oid, p.privilege)
       union all
       select 'execute ' || f.pronamespace::regnamespace || '.' || f.proname from pg_proc f
       where f.pronamespace in ('public'::regnamespace, 'private'::regnamespace)
         and has_function_privilege($1, f.oid, 'EXECUTE')`,
      [role],
    );
    expect(rows.map(({ item }) => item).sort()).toEqual([...expected].sort());
  });

  it("anon private şemasına giremez", async () => {
    const { rows } = await db.query("select has_schema_privilege('anon', 'private', 'USAGE') as allowed");
    expect(rows).toEqual([{ allowed: false }]);
  });

  it("politikalar tam olarak beklenenler ve yalnızca giriş yapmış kullanıcı için", async () => {
    const { rows } = await db.query<{ item: string }>(
      `select tablename || ' ' || cmd || ' ' || policyname || ' ' || array_to_string(roles, ',') as item
       from pg_policies where schemaname in ('public', 'private', 'storage')`,
    );
    expect(rows.map(({ item }) => item).sort()).toEqual([
      "audit_log SELECT audit_log_select_admin authenticated",
      "notifications SELECT notifications_select_own authenticated",
      "notifications UPDATE notifications_update_own authenticated",
      "objects SELECT request_photos_select_with_request authenticated",
      "profiles SELECT profiles_select_own_or_by_role authenticated",
      "profiles UPDATE profiles_update_own authenticated",
      "request_comments INSERT request_comments_insert_own_request_or_team authenticated",
      "request_comments SELECT request_comments_select_own_request_or_team authenticated",
      "requests INSERT requests_insert_own authenticated",
      "requests SELECT requests_select_own_or_team authenticated",
      "requests UPDATE requests_update_team authenticated",
    ]);
  });

  it("fonksiyonların search_path değeri sabit", async () => {
    const { rows } = await db.query(
      `select proname from pg_proc where pronamespace in ('public'::regnamespace, 'private'::regnamespace)
       and not coalesce('search_path=""' = any (proconfig), false)`,
    );
    expect(rows).toEqual([]);
  });

  // Tablo yetkisi yanlışlıkla verilse bile RLS tek başına satırları gizlemeli.
  it.each(["anon", "authenticated"])("yetki verilse bile %s satır göremez ve ekleyemez", async (role) => {
    await inRollback(db, async (tx) => {
      await tx.query("insert into auth.users (id) values ('00000000-0000-4000-8000-000000000001')");
      await tx.query("insert into auth.users (id) values ('00000000-0000-4000-8000-000000000002')");
      // Birinci kullanıcının profili kalır, ikincisi aşağıda eklenmek istenir.
      await tx.query("delete from public.profiles where id = '00000000-0000-4000-8000-000000000002'");
      await tx.exec(`grant all on public.profiles to ${role}; set local role ${role};`);
      expect((await tx.query("select id from public.profiles")).rows).toEqual([]);
      await expect(
        tx.query("insert into public.profiles (id) values ('00000000-0000-4000-8000-000000000002')"),
      ).rejects.toThrow(/row-level security/);
    });
  });
});
