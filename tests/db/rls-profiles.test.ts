import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actAs, actAsOwner, addUser, createTestDb, inRollback, userId } from "./test-db";

const student = userId(1);
const otherStudent = userId(2);
const staff = userId(3);
const admin = userId(4);

describe("profiles erişimi", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  const scenario = (run: (tx: Transaction) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2);
      await addUser(tx, 3, "staff");
      await addUser(tx, 4, "admin");
      await run(tx);
    });
  const visibleIds = async (tx: Transaction) =>
    (await tx.query<{ id: string }>("select id from public.profiles order by id")).rows.map(({ id }) => id);

  it.each([
    ["student yalnızca kendini", student, [student]],
    ["staff kendini ve çalışanları", staff, [staff, admin]],
    ["admin herkesi", admin, [student, otherStudent, staff, admin]],
    ["profili olmayan hesap hiç kimseyi", userId(99), []],
  ])("%s görür", async (_name, id, expected) => {
    await scenario(async (tx) => {
      await actAs(tx, id);
      expect(await visibleIds(tx)).toEqual(expected);
    });
  });

  it("token'a yazılan admin rolü yetki vermez", async () => {
    await scenario(async (tx) => {
      const claim = { role: "admin" };
      await actAs(tx, student, { user_role: "admin", user_metadata: claim, app_metadata: claim });
      expect(await visibleIds(tx)).toEqual([student]);
    });
  });

  it("alınan rol, aynı token ile hemen geçersiz olur", async () => {
    await scenario(async (tx) => {
      await tx.query("update public.profiles set role = 'student' where id = $1", [staff]);
      await actAs(tx, staff);
      expect(await visibleIds(tx)).toEqual([staff]);
    });
  });

  it.each([student, staff, admin])("kullanıcı yalnızca kendi adını değiştirir (%s)", async (id) => {
    await scenario(async (tx) => {
      await actAs(tx, id);
      const { rows } = await tx.query("update public.profiles set full_name = 'Yeni Ad' returning id");
      expect(rows).toEqual([{ id }]);
      await actAsOwner(tx);
      const changed = await tx.query("select id from public.profiles where full_name = 'Yeni Ad'");
      expect(changed.rows).toEqual([{ id }]);
    });
  });

  describe.each([
    ["anon", null],
    ["student", student],
    ["staff", staff],
    ["admin", admin],
  ])("%s", (_role, id) => {
    it.each([
      ["kendi rolünü yükseltemez", `update public.profiles set role = 'admin' where id = '${id ?? student}'`],
      ["başkasının rolünü değiştiremez", `update public.profiles set role = 'staff' where id = '${otherStudent}'`],
      ["profil kimliğini değiştiremez", `update public.profiles set id = '${userId(98)}'`],
      ["profil ekleyemez", `insert into public.profiles (id, role) values ('${userId(98)}', 'admin')`],
      ["profil silemez", "delete from public.profiles"],
    ])("%s", async (_name, sql) => {
      await scenario(async (tx) => {
        await actAs(tx, id);
        await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
      });
    });
  });

  it("anon profilleri okuyamaz", async () => {
    await scenario(async (tx) => {
      await actAs(tx, null);
      await expect(tx.query("select id from public.profiles")).rejects.toThrow(/permission denied/);
    });
  });

  it.each([
    `update public.profiles set role = 'admin' where id = '${student}'`,
    `insert into public.profiles (id, role) values ('${userId(98)}', 'admin')`,
    "delete from public.profiles",
  ])("sunucu anahtarı da profile doğrudan yazamaz: %s", async (sql) => {
    await scenario(async (tx) => {
      await tx.exec("set local role service_role");
      await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
    });
  });
});
