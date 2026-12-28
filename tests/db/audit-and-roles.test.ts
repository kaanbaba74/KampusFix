import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actAs, actAsOwner, addRequest, addUser, createTestDb, inRollback, userId } from "./test-db";

const student = userId(1);
const staff = userId(2);
const admin = userId(3);
const otherAdmin = userId(4);

describe("denetim kaydı ve rol değişikliği", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  const scenario = (run: (tx: Transaction, requestId: string) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2, "staff");
      await addUser(tx, 3, "admin");
      await addUser(tx, 4, "admin");
      const { id } = await addRequest(tx, student);
      await run(tx, id);
    });
  const auditOf = async (tx: Transaction, recordId: string) => {
    await actAsOwner(tx);
    const sql = "select actor_id, action, details from public.audit_log where record_id = $1 order by id";
    return (await tx.query(sql, [recordId])).rows;
  };
  const roleOf = async (tx: Transaction, id: string) =>
    (await tx.query<{ role: string }>("select role from public.profiles where id = $1", [id])).rows[0].role;
  const roles: Record<string, string> = { [student]: "student", [staff]: "staff", [admin]: "admin", [otherAdmin]: "admin" };
  const changeRole = (tx: Transaction, actor: string | null, target: string, role: string | null, expected: string | null = roles[target] ?? "student") =>
    tx.query("select public.change_user_role($1, $2, $3, $4)", [actor, target, expected, role]);

  it("personelin her değişikliği kendi adıyla kaydedilir, talep metni yazılmaz", async () => {
    await scenario(async (tx, id) => {
      await actAs(tx, staff);
      await tx.query(
        "update public.requests set status = 'progress', priority = 'high', assigned_to = $1 where id = $2",
        [staff, id],
      );
      const rows = await auditOf(tx, id);
      expect(rows).toHaveLength(3);
      expect(rows).toEqual(
        expect.arrayContaining([
          { actor_id: staff, action: "request.status_changed", details: { from: "new", to: "progress" } },
          { actor_id: staff, action: "request.priority_changed", details: { from: "normal", to: "high" } },
          { actor_id: staff, action: "request.assignee_changed", details: { from: null, to: staff } },
        ]),
      );
    });
  });

  it("değer değişmediyse kayıt oluşmaz", async () => {
    await scenario(async (tx, id) => {
      await actAs(tx, staff);
      await tx.query("update public.requests set status = 'new' where id = $1", [id]);
      expect(await auditOf(tx, id)).toEqual([]);
    });
  });

  it("denetim kaydını yalnızca admin okur", async () => {
    await scenario(async (tx, id) => {
      await actAs(tx, staff);
      await tx.query("update public.requests set status = 'progress' where id = $1", [id]);
      const read = async () => (await tx.query("select id from public.audit_log where record_id = $1", [id])).rows.length;
      expect(await read()).toBe(0);
      await actAsOwner(tx);
      await actAs(tx, student);
      expect(await read()).toBe(0);
      await actAsOwner(tx);
      await actAs(tx, admin);
      expect(await read()).toBe(1);
    });
  });

  describe.each([
    ["anon", null],
    ["student", student],
    ["staff", staff],
    ["admin", admin],
  ])("%s", (_role, id) => {
    it.each([
      [
        "denetim kaydı ekleyemez",
        `insert into public.audit_log (actor_id, action, record_id) values ('${student}', 'request.deleted', '${student}')`,
      ],
      ["denetim kaydını değiştiremez", "update public.audit_log set actor_id = null"],
      ["denetim kaydını silemez", "delete from public.audit_log"],
      [
        "rol değiştirme işlemini doğrudan çağıramaz",
        `select public.change_user_role('${admin}', '${student}', 'student', 'admin')`,
      ],
    ])("%s", async (_name, sql) => {
      await scenario(async (tx) => {
        await actAs(tx, id);
        await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
      });
    });
  });

  it("admin adına sunucu rolü değiştirir, işlem admin adıyla kaydedilir", async () => {
    await scenario(async (tx) => {
      await tx.exec("set local role service_role");
      await changeRole(tx, admin, student, "staff");
      expect(await roleOf(tx, student)).toBe("staff");
      expect(await auditOf(tx, student)).toEqual([
        { actor_id: admin, action: "profile.role_changed", details: { from: "student", to: "staff" } },
      ]);
    });
  });

  it.each([
    ["student rol değiştiremez", student, staff, "student", /yalnızca admin/],
    ["student kendini yükseltemez", student, student, "admin", /yalnızca admin/],
    ["staff rol değiştiremez", staff, student, "staff", /yalnızca admin/],
    ["olmayan kişi rol değiştiremez", userId(99), student, "staff", /yalnızca admin/],
    ["admin kendi rolünü değiştiremez", admin, admin, "student", /kendi rolünü/],
    ["olmayan kişiye rol verilemez", admin, userId(99), "staff", /bulunamadı/],
    ["işlemi yapan boş olamaz", null, student, "admin", /eksik bilgi/],
    ["tanınmayan rol verilemez", admin, student, "owner", /user_role/],
  ])("%s", async (_name, actor, target, role, message) => {
    await scenario(async (tx) => {
      await tx.exec("set local role service_role");
      await expect(changeRole(tx, actor, target, role)).rejects.toThrow(message);
    });
  });

  it("rol bu arada değiştiyse üzerine yazılmaz, kayıt da düşmez", async () => {
    await scenario(async (tx) => {
      await tx.exec("set local role service_role");
      await changeRole(tx, admin, student, "staff");
      await tx.exec("savepoint once");
      await expect(changeRole(tx, otherAdmin, student, "admin")).rejects.toMatchObject({ code: "PT409" });
      await tx.exec("rollback to once");
      expect(await roleOf(tx, student)).toBe("staff");
      expect(await auditOf(tx, student)).toHaveLength(1);
    });
  });

  it("görülen rol boş gönderilemez", async () => {
    await scenario(async (tx) => {
      await tx.exec("set local role service_role");
      await expect(changeRole(tx, admin, student, "staff", null)).rejects.toThrow(/eksik bilgi/);
    });
  });

  it("e-postası onaylanmamış hesaba yetki verilmez, yetkisi geri alınabilir", async () => {
    await scenario(async (tx) => {
      await tx.query("update auth.users set email_confirmed_at = null where id in ($1, $2)", [student, staff]);
      await tx.exec("set local role service_role");
      await changeRole(tx, admin, staff, "student");
      expect(await roleOf(tx, staff)).toBe("student");
      await expect(changeRole(tx, admin, student, "staff")).rejects.toMatchObject({ code: "PT412" });
    });
  });

  it("çakışma korumasız eski işlem kaldırıldı", async () => {
    const { rows } = await db.query("select pronargs from pg_proc where proname = 'change_user_role'");
    expect(rows).toEqual([{ pronargs: 4 }]);
  });

  it("yetkisi alınan admin artık rol değiştiremez", async () => {
    await scenario(async (tx) => {
      await tx.exec("set local role service_role");
      await changeRole(tx, admin, otherAdmin, "student");
      await expect(changeRole(tx, otherAdmin, admin, "student")).rejects.toThrow(/yalnızca admin/);
    });
  });
});
