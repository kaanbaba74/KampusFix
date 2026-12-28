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

  it.each(["anon", "authenticated"])("%s rolünün hiçbir tablo, sıra veya fonksiyon yetkisi yok", async (role) => {
    const { rows } = await db.query(
      `select c.relname, p.privilege
       from pg_class c
       cross join unnest(array['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER','MAINTAIN']) as p(privilege)
       where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p', 'v', 'm')
         and has_table_privilege($1, c.oid, p.privilege)
       union all
       select c.relname, p.privilege
       from pg_class c cross join unnest(array['USAGE','SELECT','UPDATE']) as p(privilege)
       where c.relnamespace = 'public'::regnamespace and c.relkind = 'S'
         and has_sequence_privilege($1, c.oid, p.privilege)
       union all
       select f.proname, 'EXECUTE' from pg_proc f
       where f.pronamespace = 'public'::regnamespace and has_function_privilege($1, f.oid, 'EXECUTE')`,
      [role],
    );
    expect(rows).toEqual([]);
  });

  it("fonksiyonların search_path değeri sabit", async () => {
    const { rows } = await db.query(
      `select proname from pg_proc where pronamespace = 'public'::regnamespace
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
