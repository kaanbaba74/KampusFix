import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addRequest, addUser, createTestDb, inRollback, planOf, userId } from "./test-db";

describe("requests", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  it("yeni talep 'new' durumunda ve normal öncelikle açılır", async () => {
    await inRollback(db, async (tx) => {
      expect(await addRequest(tx, await addUser(tx, 1))).toMatchObject({ status: "new", priority: "normal" });
    });
  });

  it.each([
    ["title", "Kısa"],
    ["title", "x".repeat(121)],
    ["title", "\n\n\n\n\n\n"],
    ["title", null],
    ["description", "Çok kısa"],
    ["description", "x".repeat(2001)],
    ["location", " A Blok"],
    ["location", null],
    ["category", "asansör"],
    ["category", null],
    ["priority", "acil"],
    ["status", "silindi"],
    ["created_by", userId(99)],
    ["assigned_to", userId(99)],
  ])("geçersiz değeri reddeder: %s = %j", async (column, value) => {
    await inRollback(db, async (tx) => {
      const { id } = await addRequest(tx, await addUser(tx, 1));
      await expect(
        tx.query(`update public.requests set ${column} = $1 where id = $2`, [value, id]),
      ).rejects.toThrow(/check constraint|not-null|invalid input value|foreign key|yalnızca personele/);
    });
  });

  it("hesap silinince talep kalır, kişi bağı kopar", async () => {
    await inRollback(db, async (tx) => {
      const student = await addUser(tx, 1);
      const staff = await addUser(tx, 2, "staff");
      const { id } = await addRequest(tx, student);
      await tx.query("update public.requests set assigned_to = $1 where id = $2", [staff, id]);
      await tx.query("delete from auth.users");
      const { rows } = await tx.query("select id, created_by, assigned_to from public.requests");
      expect(rows).toEqual([{ id, created_by: null, assigned_to: null }]);
    });
  });

  it("güncellemede updated_at yenilenir", async () => {
    await inRollback(db, async (tx) => {
      const { id } = await addRequest(tx, await addUser(tx, 1));
      const { rows } = await tx.query(
        `update public.requests set status = 'progress', updated_at = '2000-01-01' where id = $1
         returning updated_at = now() as fresh`,
        [id],
      );
      expect(rows).toEqual([{ fresh: true }]);
    });
  });

  it.each([
    ["requests_created_by_created_at_idx", `where created_by = '${userId(1)}'`],
    ["requests_status_created_at_idx", "where status = 'new'"],
    ["requests_assigned_to_created_at_idx", `where assigned_to = '${userId(1)}'`],
    ["requests_created_at_idx", ""],
  ])("liste sorgusu %s indeksini ek sıralama yapmadan kullanabilir", async (index, where) => {
    await inRollback(db, async (tx) => {
      const plan = await planOf(tx, `select id from public.requests ${where} order by created_at desc limit 20`);
      expect(plan).toContain(index);
      expect(plan).not.toContain("Sort");
    });
  });
});
