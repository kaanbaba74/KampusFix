import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actAs, actAsOwner, addRequest, addUser, createTestDb, inRollback, planOf, userId } from "./test-db";

const student = userId(1);
const staff = userId(2);
const colleague = userId(3);
const admin = userId(4);

type AuditFilter = { action?: string; actor?: string; from?: string; to?: string; skip?: number; take?: number };

describe("yöneticinin okuması", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  const scenario = (run: (tx: Transaction, requestId: string) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2, "staff");
      await addUser(tx, 3, "staff");
      await addUser(tx, 4, "admin");
      // Kurulumdaki rol atamaları da kayda düşer; denemeler boş kayıtla başlar.
      await tx.exec("delete from public.audit_log; update public.profiles set created_at = now() - interval '1 day' + right(id::text, 2)::int * interval '1 minute'");
      await run(tx, (await addRequest(tx, student)).id);
    });
  const as = async (tx: Transaction, id: string | null) => {
    await actAsOwner(tx);
    await actAs(tx, id);
  };
  const users = async (tx: Transaction, { id = null, role = null, skip = 0, take = 50 }: { id?: string | null; role?: string | null; skip?: number; take?: number } = {}) =>
    (await tx.query<Record<string, unknown>>("select * from public.get_users($1, $2, $3, $4)", [id, role, skip, take])).rows;
  const audit = async (tx: Transaction, { action, actor, from, to, skip = 0, take = 50 }: AuditFilter = {}) =>
    (
      await tx.query<Record<string, unknown>>("select * from public.get_audit_log($1, $2, $3, $4, $5, $6)", [
        action ?? null, actor ?? null, from ?? null, to ?? null, skip, take,
      ])
    ).rows;

  describe("kullanıcı listesi", () => {
    it("yöneticiye yalnızca gerekli alanlar, yeniden eskiye", async () => {
      await scenario(async (tx) => {
        await actAs(tx, admin);
        const rows = await users(tx);
        expect(rows.map(({ id }) => id)).toEqual([admin, colleague, staff, student]);
        expect(Object.keys(rows[0]).sort()).toEqual(["created_at", "email", "email_confirmed", "full_name", "id", "role"]);
        expect(rows[3]).toMatchObject({ full_name: "Kişi 1", email: "kisi1@example.test", email_confirmed: true, role: "student" });
        expect((await users(tx, { role: "staff" })).map(({ id }) => id)).toEqual([colleague, staff]);
        expect((await users(tx, { id: staff })).map(({ id }) => id)).toEqual([staff]);
        expect((await users(tx, { skip: 1, take: 2 })).map(({ id }) => id)).toEqual([colleague, staff]);
      });
    });

    it("tek istekte en çok 51 satır; eksi değer hata vermez", async () => {
      await scenario(async (tx) => {
        for (let n = 10; n < 65; n++) await addUser(tx, n);
        await actAs(tx, admin);
        expect(await users(tx, { skip: -5, take: 1000 })).toHaveLength(51);
        expect(await users(tx, { take: -1 })).toEqual([]);
      });
    });
  });

  describe("denetim kaydı", () => {
    it("değişiklikler adlarla gelir, talep ve kişi okunurken bulunur", async () => {
      await scenario(async (tx, requestId) => {
        await actAs(tx, staff);
        await tx.query("update public.requests set assigned_to = $1 where id = $2", [colleague, requestId]);
        await actAsOwner(tx);
        await tx.query("select public.change_user_role($1, $2, 'student', 'staff')", [admin, student]);
        await as(tx, admin);
        const rows = await audit(tx);
        expect(rows).toMatchObject([
          { action: "profile.role_changed", record_id: student, target_name: "Kişi 1", target_exists: true, old_value: "student", new_value: "staff", actor_id: admin, actor_name: "Kişi 4" },
          { action: "request.assignee_changed", record_id: requestId, target_name: "Lamba yanmıyor", target_exists: true, old_value: null, new_value: "Kişi 3", actor_name: "Kişi 2" },
        ]);
      });
    });

    it("silinen hesap ve talep kaydı bozmaz", async () => {
      await scenario(async (tx, requestId) => {
        await actAs(tx, staff);
        await tx.query("update public.requests set assigned_to = $1 where id = $2", [colleague, requestId]);
        await actAsOwner(tx);
        await tx.query("delete from auth.users where id in ($1, $2)", [staff, colleague]);
        await tx.query("delete from public.requests");
        await actAs(tx, admin);
        const gone = { target_name: null, target_exists: false, actor_id: null, actor_name: null };
        // Hesap silinince atama kendiliğinden kalkar; bu da kayda düşer.
        expect(await audit(tx)).toMatchObject([{ ...gone, old_value: "", new_value: null }, { ...gone, old_value: null, new_value: "" }]);
      });
    });

    it("işlem, kişi, gün ve sayfa süzgeci; günler Türkiye saatiyle ve son gün dahil", async () => {
      await scenario(async (tx, requestId) => {
        const add = (action: string, actor: string, time: string) =>
          tx.query("insert into public.audit_log (action, actor_id, record_id, created_at) values ($1, $2, $3, $4)", [action, actor, requestId, time]);
        // Türkiye'de 1 Aralık 00:30, 1 Aralık 23:30 ve 2 Aralık 00:30
        await add("request.status_changed", staff, "2026-11-30T21:30:00Z");
        await add("request.priority_changed", staff, "2026-12-01T20:30:00Z");
        await add("request.status_changed", admin, "2026-12-01T21:30:00Z");
        await actAs(tx, admin);
        const hours = async (filter: AuditFilter) => (await audit(tx, filter)).map(({ created_at }) => (created_at as Date).toISOString().slice(8, 13));
        expect(await hours({})).toEqual(["01T21", "01T20", "30T21"]);
        expect(await hours({ action: "request.status_changed" })).toEqual(["01T21", "30T21"]);
        expect(await hours({ actor: staff })).toEqual(["01T20", "30T21"]);
        expect(await hours({ from: "2026-12-01", to: "2026-12-01" })).toEqual(["01T20", "30T21"]);
        expect(await hours({ from: "2026-12-02" })).toEqual(["01T21"]);
        expect(await hours({ skip: 1, take: 1 })).toEqual(["01T20"]);
        expect(await hours({ action: "request.status_changed", actor: staff, to: "2026-12-01" })).toEqual(["30T21"]);
      });
    });
  });

  it("öğrenci, personel ve profilsiz hesap boş alır; anon çağıramaz", async () => {
    await scenario(async (tx, requestId) => {
      await actAs(tx, staff);
      await tx.query("update public.requests set status = 'progress' where id = $1", [requestId]);
      for (const id of [student, staff, userId(99)]) {
        await as(tx, id);
        expect([await users(tx), await users(tx, { id: student }), await audit(tx)]).toEqual([[], [], []]);
      }
      // Token'a yazılmış sahte rol
      await actAsOwner(tx);
      await actAs(tx, student, { user_role: "admin", app_metadata: { role: "admin" } });
      expect([await users(tx), await audit(tx)]).toEqual([[], []]);
    });
    for (const read of [users, audit]) {
      await scenario(async (tx) => {
        await as(tx, null);
        await expect(read(tx)).rejects.toThrow(/permission denied/);
      });
    }
  });

  // Fonksiyonun kendi sorgusu, parametreleri değerleriyle değiştirilerek planlanır.
  it.each<[string, string, Record<string, string>]>([
    ["get_users", "profiles_created_at_idx", {}],
    ["get_users", "profiles_role_created_at_idx", { only_role: "'staff'::public.user_role" }],
    ["get_audit_log", "audit_log_created_at_idx", {}],
    ["get_audit_log", "audit_log_action_created_at_idx", { only_action: "'profile.role_changed'::text" }],
    ["get_audit_log", "audit_log_actor_id_created_at_idx", { only_actor: `'${staff}'::uuid` }],
  ])("%s: %s", async (name, index, filter) => {
    await scenario(async (tx) => {
      const { rows } = await tx.query<{ prosrc: string }>("select prosrc from pg_proc where proname = $1", [name]);
      const values: Record<string, string> = {
        only_id: "null::uuid", only_role: "null::public.user_role", only_action: "null::text", only_actor: "null::uuid",
        from_day: "null::date", to_day: "null::date", skip_rows: "0", take_rows: "21", ...filter,
      };
      const query = /return query([\s\S]*?);/.exec(rows[0].prosrc)![1].replace(/\b(?:only|from|to|skip|take)_[a-z]+\b/g, (word) => values[word] ?? word);
      expect(await planOf(tx, query)).toContain(`using ${index}`);
    });
  });
});
