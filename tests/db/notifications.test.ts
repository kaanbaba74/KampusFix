import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actAs, actAsOwner, addRequest, addUser, createTestDb, inRollback, planOf, userId } from "./test-db";

const student = userId(1);
const otherStudent = userId(2);
const staff = userId(3);
const colleague = userId(4);
const admin = userId(5);

describe("bildirimler", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  const scenario = (run: (tx: Transaction, requestId: string) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2);
      await addUser(tx, 3, "staff");
      await addUser(tx, 4, "staff");
      await addUser(tx, 5, "admin");
      await run(tx, (await addRequest(tx, student)).id);
    });
  const as = async (tx: Transaction, id: string | null) => {
    await actAsOwner(tx);
    if (id) await actAs(tx, id);
  };
  const change = (tx: Transaction, id: string, set: string) => tx.query(`update public.requests set ${set} where id = $1`, [id]);
  const all = async (tx: Transaction) => {
    await actAsOwner(tx);
    return (await tx.query("select recipient_id, kind, new_status, is_read from public.notifications order by kind, new_status")).rows;
  };
  const visible = async (tx: Transaction, id: string) => {
    await as(tx, id);
    return (await tx.query<Record<string, unknown>>("select * from public.notifications")).rows;
  };
  const status = (recipient_id: string, new_status: string) => ({ recipient_id, kind: "request_status_changed", new_status, is_read: false });
  const assigned = (recipient_id: string) => ({ recipient_id, kind: "request_assigned", new_status: null, is_read: false });

  it.each([staff, admin, null])("durum sahibine, atama atanan kişiye bildirilir (işlemi yapan: %s)", async (actor) => {
    await scenario(async (tx, id) => {
      await as(tx, actor);
      await change(tx, id, `status = 'progress', assigned_to = '${colleague}'`);
      expect(await all(tx)).toEqual([status(student, "progress"), assigned(colleague)]);
    });
  });

  it("atama devredilince yalnızca yeni kişiye; kaldırılınca, öncelik değişince veya değer aynıysa kimseye bildirim gitmez", async () => {
    await scenario(async (tx, id) => {
      await change(tx, id, `assigned_to = '${colleague}'`);
      await actAs(tx, admin);
      await change(tx, id, `assigned_to = '${staff}'`);
      await change(tx, id, `assigned_to = '${staff}', status = 'new', priority = 'high'`);
      await change(tx, id, "assigned_to = null");
      expect(await all(tx)).toEqual(expect.arrayContaining([assigned(colleague), assigned(staff)]));
      expect(await all(tx)).toHaveLength(2);
    });
  });

  it("kişi kendi işlemi için bildirim almaz", async () => {
    await scenario(async (tx, id) => {
      // Eskiden öğrenci olan personel kendi talebini işler ve kendine atar.
      await tx.query("update public.profiles set role = 'staff' where id = $1", [student]);
      await actAs(tx, student);
      await change(tx, id, `status = 'progress', assigned_to = '${student}'`);
      expect(await all(tx)).toEqual([]);
    });
  });

  it("sahibi silinmiş talepte hata oluşmaz", async () => {
    await scenario(async (tx, id) => {
      await tx.query("delete from auth.users where id = $1", [student]);
      await actAs(tx, staff);
      await change(tx, id, "status = 'progress'");
      expect(await all(tx)).toEqual([]);
    });
  });

  it("geri alınan işlem bildirim bırakmaz", async () => {
    await scenario(async (tx, id) => {
      await tx.exec("savepoint once");
      await expect(change(tx, id, `assigned_to = '${colleague}', status = 'resolved'`)).rejects.toMatchObject({ code: "23514" });
      await tx.exec("rollback to once");
      expect(await all(tx)).toEqual([]);
    });
  });

  it("öğrenciye giden bildirimde personel, öncelik veya atama bilgisi yok", async () => {
    await scenario(async (tx, id) => {
      await actAs(tx, staff);
      await change(tx, id, `status = 'progress', priority = 'high', assigned_to = '${colleague}'`);
      const rows = await visible(tx, student);
      expect(rows).toHaveLength(1);
      expect(Object.keys(rows[0]).sort()).toEqual(["created_at", "id", "is_read", "kind", "new_status", "recipient_id", "request_id"]);
      expect(JSON.stringify(rows)).not.toMatch(new RegExp(`${staff}|${colleague}|high|assigned`));
    });
  });

  it("herkes yalnızca kendi bildirimini okur, yönetici de", async () => {
    await scenario(async (tx, id) => {
      await change(tx, id, `status = 'progress', assigned_to = '${colleague}'`);
      const counts = [];
      for (const person of [student, colleague, otherStudent, staff, admin]) counts.push((await visible(tx, person)).length);
      expect(counts).toEqual([1, 1, 0, 0, 0]);
    });
  });

  it("personellikten çıkan kişi eski atama bildirimini görmez", async () => {
    await scenario(async (tx, id) => {
      await change(tx, id, `assigned_to = '${colleague}'`);
      await tx.query("update public.profiles set role = 'student' where id = $1", [colleague]);
      expect(await visible(tx, colleague)).toEqual([]);
    });
  });

  it("kullanıcı kendi bildirimini okundu yapar; başkasınınki değişmez", async () => {
    await scenario(async (tx, id) => {
      await change(tx, id, `status = 'progress', assigned_to = '${colleague}'`);
      const mark = () => tx.query("update public.notifications set is_read = true returning recipient_id");
      await as(tx, otherStudent);
      expect((await mark()).rows).toEqual([]);
      await as(tx, student);
      expect((await mark()).rows).toEqual([{ recipient_id: student }]);
      expect(await all(tx)).toEqual([{ ...status(student, "progress"), is_read: true }, assigned(colleague)]);
    });
  });

  describe.each([
    ["anon", null, "anon"],
    ["öğrenci", student, "authenticated"],
    ["personel", staff, "authenticated"],
    ["yönetici", admin, "authenticated"],
    ["sunucu anahtarı", null, "service_role"],
  ])("%s", (_name, id, role) => {
    it.each([
      ["ekleyemez", `insert into public.notifications (recipient_id, kind, request_id) select '${student}', 'request_assigned', id from public.requests`],
      ["silemez", "delete from public.notifications"],
      ["alıcıyı değiştiremez", `update public.notifications set recipient_id = '${otherStudent}'`],
      ["içeriği değiştiremez", "update public.notifications set new_status = 'closed'"],
      ["zamanı değiştiremez", "update public.notifications set created_at = now(), is_read = true"],
    ])("%s", async (_action, sql) => {
      await scenario(async (tx, requestId) => {
        await change(tx, requestId, "status = 'progress'");
        if (role === "service_role") await tx.exec("set local role service_role");
        else await actAs(tx, id);
        await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
      });
    });
  });

  it("liste ve okunmamış sayısı indeks kullanır", async () => {
    await scenario(async (tx) => {
      const own = `from public.notifications where recipient_id = '${student}'`;
      expect(await planOf(tx, `select id ${own} order by created_at desc, id desc limit 21`)).toContain("notifications_recipient_id_created_at_idx");
      expect(await planOf(tx, `select count(*) ${own} and not is_read`)).toContain("notifications_unread_idx");
    });
  });
});
