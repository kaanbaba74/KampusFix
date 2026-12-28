import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actAs, actAsOwner, addUser, createTestDb, inRollback, planOf, userId } from "./test-db";

const student = userId(1);
const otherStudent = userId(2);
const staff = userId(3);
const colleague = userId(4);
const admin = userId(5);

type Filter = { status?: string; category?: string; priority?: string; assignee?: string; unassigned?: boolean; skip?: number; take?: number };

describe("personel talep listesi ve atama", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  // n büyüdükçe talep yenileşir.
  const add = (tx: Transaction, n: number, fields: { category?: string; priority?: string; assignee?: string } = {}) =>
    tx.query(
      `insert into public.requests (id, title, description, location, category, priority, assigned_to, created_by, created_at)
       values ($1, $2, 'Koridordaki lamba iki gündür yanmıyor.', 'A Blok', $3, $4, $5, $6, now() - interval '1 day' + $7 * interval '1 minute')`,
      [userId(100 + n), `Talep ${n}`, fields.category ?? "electrical", fields.priority ?? "normal", fields.assignee ?? null, student, n],
    );
  const scenario = (run: (tx: Transaction) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2);
      await addUser(tx, 3, "staff");
      await addUser(tx, 4, "staff");
      await addUser(tx, 5, "admin");
      await add(tx, 1);
      await add(tx, 2, { category: "internet", assignee: staff });
      await add(tx, 3, { priority: "high", assignee: colleague });
      await add(tx, 4, { category: "internet", priority: "high" });
      await run(tx);
    });
  const as = async (tx: Transaction, id: string | null) => {
    await actAsOwner(tx);
    await actAs(tx, id);
  };
  const list = async (tx: Transaction, { status, category, priority, assignee, unassigned = false, skip = 0, take = 50 }: Filter = {}) =>
    (
      await tx.query<Record<string, unknown>>("select * from public.get_team_requests($1, $2, $3, $4, $5, $6, $7)", [
        status ?? null, category ?? null, priority ?? null, assignee ?? null, unassigned, skip, take,
      ])
    ).rows;
  const titles = async (tx: Transaction, filter?: Filter) => (await list(tx, filter)).map(({ title }) => title);
  const assigneeOf = async (tx: Transaction, n: number) =>
    (await tx.query("select * from public.get_request_assignee($1)", [userId(100 + n)])).rows;
  const audit = async (tx: Transaction) => {
    await actAsOwner(tx);
    return (await tx.query("select actor_id, action, details from public.audit_log where action like 'request.%' order by id")).rows;
  };

  it.each([staff, admin])("bütün talepler yeniden eskiye, atanan kişiyle gelir (%s)", async (id) => {
    await scenario(async (tx) => {
      await as(tx, id);
      const rows = await list(tx);
      expect(rows.map((row) => [row.title, row.assignee_kind, row.assignee_name])).toEqual([
        ["Talep 4", null, null],
        ["Talep 3", "team", "Kişi 4"],
        ["Talep 2", id === staff ? "self" : "team", "Kişi 3"],
        ["Talep 1", null, null],
      ]);
      expect(JSON.stringify(rows)).not.toContain(student);
      expect(await assigneeOf(tx, 2)).toEqual([{ assignee_id: staff, assignee_name: "Kişi 3" }]);
      expect(await assigneeOf(tx, 1)).toEqual([{ assignee_id: null, assignee_name: null }]);
      expect(await assigneeOf(tx, 99)).toEqual([]);
    });
  });

  it.each<[string, Filter, string[]]>([
    ["durum", { status: "progress" }, ["Talep 1"]],
    ["kategori", { category: "internet" }, ["Talep 4", "Talep 2"]],
    ["öncelik", { priority: "high" }, ["Talep 4", "Talep 3"]],
    ["kişi", { assignee: staff }, ["Talep 2"]],
    ["atanmamış", { unassigned: true }, ["Talep 4", "Talep 1"]],
    ["hepsi birden", { status: "new", category: "internet", priority: "high", unassigned: true }, ["Talep 4"]],
    ["eşleşmeyen", { category: "cleaning" }, []],
    ["sayfa", { skip: 1, take: 2 }, ["Talep 3", "Talep 2"]],
  ])("süzgeç: %s", async (_name, filter, expected) => {
    await scenario(async (tx) => {
      await as(tx, staff);
      await tx.query("update public.requests set status = 'progress' where id = $1", [userId(101)]);
      expect(await titles(tx, filter)).toEqual(expected);
    });
  });

  it("tek istekte en çok 51 satır; eksi değer hata vermez", async () => {
    await scenario(async (tx) => {
      for (let n = 10; n < 65; n++) await add(tx, n);
      await as(tx, staff);
      expect(await list(tx, { skip: -5, take: 1000 })).toHaveLength(51);
      expect(await list(tx, { take: -1 })).toEqual([]);
    });
  });

  it("öğrenci, talebin sahibi ve profilsiz hesap boş alır; anon çağıramaz", async () => {
    await scenario(async (tx) => {
      for (const id of [student, otherStudent, userId(99)]) {
        await as(tx, id);
        expect([await list(tx), await assigneeOf(tx, 2)]).toEqual([[], []]);
      }
    });
    for (const read of [(tx: Transaction) => list(tx), (tx: Transaction) => assigneeOf(tx, 2)]) {
      await scenario(async (tx) => {
        await as(tx, null);
        await expect(read(tx)).rejects.toThrow(/permission denied/);
      });
    }
  });

  it("token'a yazılmış sahte rol işe yaramaz", async () => {
    await scenario(async (tx) => {
      await actAs(tx, student, { user_role: "admin", app_metadata: { role: "admin" } });
      expect(await list(tx)).toEqual([]);
    });
  });

  it("artık çalışan olmayan kişinin adını yalnızca yönetici görür", async () => {
    await scenario(async (tx) => {
      await tx.query("update public.profiles set role = 'student' where id = $1", [colleague]);
      await as(tx, staff);
      expect(await assigneeOf(tx, 3)).toEqual([{ assignee_id: colleague, assignee_name: null }]);
      expect((await list(tx, { assignee: colleague }))[0]).toMatchObject({ assignee_kind: "team", assignee_name: null });
      await as(tx, admin);
      expect(await assigneeOf(tx, 3)).toEqual([{ assignee_id: colleague, assignee_name: "Kişi 4" }]);
    });
  });

  // Fonksiyonun kendi sorgusu, parametreleri değerleriyle değiştirilerek planlanır.
  it.each<[string, Record<string, string>]>([
    ["requests_created_at_idx", {}],
    ["requests_status_created_at_idx", { only_status: "'new'::public.request_status" }],
    ["requests_category_created_at_idx", { only_category: "'internet'::public.request_category" }],
    ["requests_priority_created_at_idx", { only_priority: "'high'::public.request_priority" }],
    ["requests_assigned_to_created_at_idx", { only_assignee: `'${staff}'::uuid` }],
    ["requests_unassigned_created_at_idx", { only_unassigned: "true" }],
  ])("indeks: %s", async (index, filter) => {
    await scenario(async (tx) => {
      const { rows } = await tx.query<{ prosrc: string }>("select prosrc from pg_proc where proname = 'get_team_requests'");
      const values: Record<string, string> = {
        only_status: "null::public.request_status",
        only_category: "null::public.request_category",
        only_priority: "null::public.request_priority",
        only_assignee: "null::uuid",
        only_unassigned: "false",
        viewer_id: `'${staff}'::uuid`,
        viewer_role: "'staff'::public.user_role",
        skip_rows: "0",
        take_rows: "21",
        ...filter,
      };
      const query = /return query([\s\S]*?);/.exec(rows[0].prosrc)![1].replace(/\b[a-z]+_[a-z]+\b/g, (name) => values[name] ?? name);
      // Kısmi sıralama (yalnızca aynı andaki kayıtlar id'ye göre) serbesttir; tam sıralama indeksin kullanılmadığını gösterir.
      const plan = await planOf(tx, query);
      expect(plan).toContain(`using ${index}`);
      expect(plan).toContain("Presorted Key: r.created_at");
    });
  });

  describe("atama, öncelik ve durum yazma", () => {
    const update = (tx: Transaction, set: string, params: unknown[] = []) =>
      tx.query(`update public.requests set ${set} where id = '${userId(101)}' returning id`, params);

    it.each([staff, admin])("her değişiklik denetim kaydına işlemi yapanla düşer (%s)", async (id) => {
      await scenario(async (tx) => {
        await as(tx, id);
        await update(tx, "assigned_to = $1", [colleague]);
        await update(tx, "priority = 'low'");
        await update(tx, "status = 'closed'");
        await update(tx, "assigned_to = null");
        const row = (action: string, from: string | null, to: string | null) => ({ actor_id: id, action, details: { from, to } });
        expect(await audit(tx)).toEqual([
          row("request.assignee_changed", null, colleague),
          row("request.priority_changed", "normal", "low"),
          row("request.status_changed", "new", "closed"),
          row("request.assignee_changed", colleague, null),
        ]);
      });
    });

    it.each([["öğrenci", student], ["olmayan kişi", userId(98)]])("%s atanamaz", async (_name, target) => {
      await scenario(async (tx) => {
        await as(tx, admin);
        await expect(update(tx, "assigned_to = $1", [target])).rejects.toMatchObject({ code: "23514" });
      });
    });

    it("öğrenci kendi talebinde bile hiçbirini yazamaz, kayıt düşmez", async () => {
      await scenario(async (tx) => {
        await as(tx, student);
        for (const set of ["status = 'progress'", "priority = 'high'", `assigned_to = '${staff}'`]) {
          expect((await update(tx, set)).rows).toEqual([]);
        }
        expect(await audit(tx)).toEqual([]);
      });
    });

    it.each(["title = 'Başka başlık'", "category = 'other'", `created_by = '${staff}'`, "photo_id = null", "updated_at = now()"])(
      "personel izinli olmayan alanı yazamaz: %s",
      async (set) => {
        await scenario(async (tx) => {
          await as(tx, staff);
          await expect(update(tx, set)).rejects.toThrow(/permission denied/);
        });
      },
    );

    it("eski sürüm numarasıyla gelen atama hiçbir satırı değiştirmez", async () => {
      await scenario(async (tx) => {
        await as(tx, staff);
        const stale = `assigned_to = '${staff}' where updated_at = now() - interval '1 second' and id = '${userId(101)}' returning id --`;
        expect((await update(tx, stale)).rows).toEqual([]);
        expect(await assigneeOf(tx, 1)).toEqual([{ assignee_id: null, assignee_name: null }]);
      });
    });
  });
});
