import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { addRequest, addUser, createTestDb, inRollback, planOf, userId } from "./test-db";

describe("request_comments ve audit_log", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  const addComment = "insert into public.request_comments (request_id, author_id, body) values ($1, $2, $3)";
  const addAudit = "insert into public.audit_log (actor_id, action, record_id, details) values ($1, $2, $3, $4)";

  it.each(["", " ", "\n", "x".repeat(1001)])("geçersiz yorumu reddeder (%#)", async (body) => {
    await inRollback(db, async (tx) => {
      const student = await addUser(tx, 1);
      const { id } = await addRequest(tx, student);
      await expect(tx.query(addComment, [id, student, body])).rejects.toThrow(/request_comments_body_check/);
    });
  });

  it("yazar silinince yorum kalır, talep silinince yorum da silinir", async () => {
    await inRollback(db, async (tx) => {
      const student = await addUser(tx, 1);
      const { id } = await addRequest(tx, student);
      await tx.query(addComment, [id, student, "Hâlâ yanmıyor."]);
      await tx.query("delete from auth.users");
      expect((await tx.query("select author_id from public.request_comments")).rows).toEqual([{ author_id: null }]);
      await tx.query("delete from public.requests");
      expect((await tx.query("select id from public.request_comments")).rows).toEqual([]);
    });
  });

  it("denetim kaydı, işlemi yapan ve talep silinse de kalır", async () => {
    await inRollback(db, async (tx) => {
      const staff = await addUser(tx, 1, "staff");
      const { id } = await addRequest(tx, staff);
      await tx.query(addAudit, [staff, "request.status_changed", id, { from: "new", to: "progress" }]);
      await tx.query("delete from public.requests");
      await tx.query("delete from auth.users");
      expect((await tx.query("select actor_id, record_id, details from public.audit_log where record_id = $1", [id])).rows).toEqual([
        { actor_id: null, record_id: id, details: { from: "new", to: "progress" } },
      ]);
    });
  });

  it.each([
    ["Durum değişti", {}],
    ["request.status_changed", []],
    ["request.status_changed", { note: "x".repeat(2000) }],
  ])("geçersiz denetim kaydını reddeder (%#)", async (action, details) => {
    await inRollback(db, async (tx) => {
      await expect(tx.query(addAudit, [null, action, userId(1), JSON.stringify(details)])).rejects.toThrow(
        /check constraint/,
      );
    });
  });

  it.each(["update public.audit_log set action = 'a.b'", "delete from public.audit_log", "truncate public.audit_log"])(
    "service_role denetim kaydını ekler ama değiştiremez: %s",
    async (sql) => {
      await inRollback(db, async (tx) => {
        await tx.exec("set local role service_role");
        await tx.query(addAudit, [null, "request.deleted", userId(1), {}]);
        await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
      });
    },
  );

  it.each([
    [
      "request_comments_request_id_created_at_idx",
      `select id from public.request_comments where request_id = '${userId(1)}' order by created_at limit 20`,
    ],
    [
      "audit_log_record_id_created_at_idx",
      `select id from public.audit_log where record_id = '${userId(1)}' order by created_at desc limit 20`,
    ],
  ])("liste sorgusu %s indeksini kullanabilir", async (index, sql) => {
    await inRollback(db, async (tx) => {
      const plan = await planOf(tx, sql);
      expect(plan).toContain(index);
      expect(plan).not.toContain("Sort");
    });
  });
});
