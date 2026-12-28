import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addUser, createTestDb, inRollback, listMigrations, userId } from "./test-db";

describe("kayıt olunca açılan profil", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  it("istekte admin rolü gönderilse de student olur, gönderilen ad yazılmaz", async () => {
    await inRollback(db, async (tx) => {
      const claimed = JSON.stringify({ role: "admin", full_name: "Yönetici" });
      await tx.query(
        "insert into auth.users (id, email, raw_user_meta_data, raw_app_meta_data) values ($1, 'a@example.test', $2, $2)",
        [userId(1), claimed],
      );
      const { rows } = await tx.query("select id, role, full_name from public.profiles");
      expect(rows).toEqual([{ id: userId(1), role: "student", full_name: null }]);
    });
  });

  it("profiles yetkisi olmayan Supabase Auth rolüyle de çalışır", async () => {
    await inRollback(db, async (tx) => {
      await tx.exec("set local role supabase_auth_admin;");
      await expect(tx.query("select id from public.profiles")).rejects.toThrow(/permission denied/);
    });
    await inRollback(db, async (tx) => {
      await tx.exec("set local role supabase_auth_admin;");
      await tx.query("insert into auth.users (id) values ($1)", [userId(1)]);
      await tx.exec("reset role;");
      expect((await tx.query("select role from public.profiles")).rows).toEqual([{ role: "student" }]);
    });
  });

  it("auth kullanıcısının güncellenmesi sonradan verilen rolü değiştirmez", async () => {
    await inRollback(db, async (tx) => {
      const id = await addUser(tx, 1, "staff");
      await tx.query(`update auth.users set raw_user_meta_data = '{"role":"admin"}' where id = $1`, [id]);
      expect((await tx.query("select role from public.profiles")).rows).toEqual([{ role: "staff" }]);
    });
  });

  it("trigger'dan önce açılmış hesaplara student profili ekler, var olan profile dokunmaz", async () => {
    const file = listMigrations().find((name) => name.endsWith("_create_profile_on_signup.sql"))!;
    const sql = readFileSync(join(process.cwd(), "supabase", "migrations", file), "utf8");
    await inRollback(db, async (tx) => {
      await tx.exec("drop trigger create_profile_after_signup on auth.users; drop function public.create_profile_for_new_user();");
      await tx.query("insert into auth.users (id) values ($1), ($2)", [userId(1), userId(2)]);
      await tx.query("insert into public.profiles (id, role) values ($1, 'admin')", [userId(2)]);
      await tx.exec(sql);
      const { rows } = await tx.query("select id, role from public.profiles order by id");
      expect(rows).toEqual([
        { id: userId(1), role: "student" },
        { id: userId(2), role: "admin" },
      ]);
    });
  });
});
