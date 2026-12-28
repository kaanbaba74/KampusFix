import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { notificationKinds, requestCategories, requestPriorities, requestStatuses, userRoles } from "@/lib/db-enums";
import { addUser, createTestDb, inRollback } from "./test-db";

describe("enum'lar ve profiles", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  it("enum değerleri TypeScript ile aynı", async () => {
    const { rows } = await db.query<{ name: string; values: string[] }>(
      `select t.typname as name, array_agg(e.enumlabel::text order by e.enumsortorder) as values
       from pg_type t join pg_enum e on e.enumtypid = t.oid
       where t.typnamespace = 'public'::regnamespace group by t.typname`,
    );
    expect(Object.fromEntries(rows.map((row) => [row.name, row.values]))).toEqual({
      user_role: userRoles,
      request_category: requestCategories,
      request_priority: requestPriorities,
      request_status: requestStatuses,
      notification_kind: notificationKinds,
    });
  });

  it("yeni profil student rolüyle başlar, geçersiz rolü reddeder", async () => {
    await inRollback(db, async (tx) => {
      await tx.query("insert into auth.users (id) values (gen_random_uuid())");
      await tx.query("delete from public.profiles");
      const { rows } = await tx.query("insert into public.profiles (id) select id from auth.users returning role");
      expect(rows).toEqual([{ role: "student" }]);
      await expect(tx.query("update public.profiles set role = 'owner'")).rejects.toThrow(/user_role/);
    });
  });

  it.each(["A", "x".repeat(101), " Ayşe", "Ayşe\n"])("geçersiz adı reddeder (%j)", async (name) => {
    await inRollback(db, async (tx) => {
      const id = await addUser(tx, 1);
      await expect(tx.query("update public.profiles set full_name = $1 where id = $2", [name, id])).rejects.toThrow(
        /profiles_full_name_check/,
      );
    });
  });

  it("auth kullanıcısı olmadan profil açılamaz; kullanıcı silinince profil de silinir", async () => {
    await inRollback(db, async (tx) => {
      const id = await addUser(tx, 1);
      await tx.query("delete from auth.users where id = $1", [id]);
      expect((await tx.query("select id from public.profiles")).rows).toEqual([]);
      await expect(tx.query("insert into public.profiles (id) values ($1)", [id])).rejects.toThrow(/foreign key/);
    });
  });

  it("güncellemede updated_at yenilenir, elle verilen değer yok sayılır", async () => {
    await inRollback(db, async (tx) => {
      const id = await addUser(tx, 1);
      const { rows } = await tx.query<{ fresh: boolean }>(
        "update public.profiles set updated_at = '2000-01-01' where id = $1 returning updated_at = now() as fresh",
        [id],
      );
      expect(rows).toEqual([{ fresh: true }]);
    });
  });
});
