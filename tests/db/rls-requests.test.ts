import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actAs, actAsOwner, addRequest, addUser, createTestDb, inRollback, userId } from "./test-db";

const student = userId(1);
const otherStudent = userId(2);
const staff = userId(3);
const admin = userId(4);
const everyone: [string, string | null][] = [
  ["anon", null],
  ["student", student],
  ["staff", staff],
  ["admin", admin],
];

const newRequest = `insert into public.requests (title, description, location, category, priority)
  values ('Musluk akıtıyor', 'Lavabodaki musluk sürekli damlıyor.', 'B Blok', 'plumbing', 'high')`;

describe("talep ve yorum erişimi", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  // İki öğrencinin birer talebi ve her talepte sahibinin bir yorumu
  const scenario = (run: (tx: Transaction, ids: { own: string; other: string }) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2);
      await addUser(tx, 3, "staff");
      await addUser(tx, 4, "admin");
      const own = (await addRequest(tx, student)).id;
      const other = (await addRequest(tx, otherStudent)).id;
      await tx.query(
        "insert into public.request_comments (request_id, author_id, body) values ($1, $2, 'Benim'), ($3, $4, 'Onun')",
        [own, student, other, otherStudent],
      );
      await run(tx, { own, other });
    });
  const count = async (tx: Transaction, sql: string, params: unknown[] = []) => (await tx.query(sql, params)).rows.length;

  const authorsOf = async (tx: Transaction, body: string) =>
    (await tx.query("select author_id from public.request_comments where body = $1", [body])).rows;

  it("student yalnızca kendi talebini ve yorumlarını görür", async () => {
    await scenario(async (tx, { own, other }) => {
      await actAs(tx, student);
      expect((await tx.query("select id from public.requests")).rows).toEqual([{ id: own }]);
      expect((await tx.query("select body from public.request_comments")).rows).toEqual([{ body: "Benim" }]);
      // Kimliği bilse bile okuyamaz.
      expect(await count(tx, "select id from public.requests where id = $1", [other])).toBe(0);
      expect(await count(tx, "select id from public.request_comments where request_id = $1", [other])).toBe(0);
    });
  });

  it.each([staff, admin])("personel ve admin bütün talepleri ve yorumları görür (%s)", async (id) => {
    await scenario(async (tx) => {
      await actAs(tx, id);
      expect(await count(tx, "select id from public.requests")).toBe(2);
      expect(await count(tx, "select id from public.request_comments")).toBe(2);
    });
  });

  it("profili olmayan hesap hiçbir şey göremez ve ekleyemez", async () => {
    await scenario(async (tx) => {
      await actAs(tx, userId(99));
      expect(await count(tx, "select id from public.requests")).toBe(0);
      expect(await count(tx, "select id from public.request_comments")).toBe(0);
      await expect(tx.query(newRequest)).rejects.toThrow(/row-level security/);
    });
  });

  it("student talebi kendi adına, yeni ve atanmamış açılır", async () => {
    await scenario(async (tx) => {
      await actAs(tx, student);
      await tx.query(newRequest);
      // assigned_to kullanıcı oturumuyla okunamaz.
      await actAsOwner(tx);
      const { rows } = await tx.query(
        "select created_by, status, assigned_to, priority from public.requests where title = 'Musluk akıtıyor'",
      );
      expect(rows).toEqual([{ created_by: student, status: "new", assigned_to: null, priority: "high" }]);
    });
  });

  it.each([staff, admin])("personel ve admin talep açamaz (%s)", async (id) => {
    await scenario(async (tx) => {
      await actAs(tx, id);
      await expect(tx.query(newRequest)).rejects.toThrow(/row-level security/);
    });
  });

  it.each([
    ["created_by", otherStudent],
    ["status", "closed"],
    ["assigned_to", staff],
    ["id", userId(50)],
    ["created_at", "2000-01-01"],
  ])("student talep açarken %s gönderemez", async (column, value) => {
    await scenario(async (tx) => {
      await actAs(tx, student);
      await expect(
        tx.query(
          `insert into public.requests (title, description, location, category, ${column})
           values ('Musluk akıtıyor', 'Lavabodaki musluk sürekli damlıyor.', 'B Blok', 'plumbing', $1)`,
          [value],
        ),
      ).rejects.toThrow(/permission denied/);
    });
  });

  it.each(["status = 'closed'", "priority = 'high'", `assigned_to = '${student}'`])(
    "student hiçbir talebi güncelleyemez: %s",
    async (change) => {
      await scenario(async (tx) => {
        await actAs(tx, student);
        expect(await count(tx, `update public.requests set ${change} returning id`)).toBe(0);
        await actAsOwner(tx);
        expect(await count(tx, `select id from public.requests where ${change}`)).toBe(0);
      });
    },
  );

  it.each([staff, admin])("personel ve admin durum, öncelik ve atamayı değiştirir (%s)", async (id) => {
    await scenario(async (tx, { own }) => {
      await actAs(tx, id);
      await tx.query("update public.requests set status = 'progress', priority = 'high', assigned_to = $1 where id = $2", [
        staff,
        own,
      ]);
      await actAsOwner(tx);
      const { rows } = await tx.query("select status, priority, assigned_to from public.requests where id = $1", [own]);
      expect(rows).toEqual([{ status: "progress", priority: "high", assigned_to: staff }]);
    });
  });

  it.each([
    "title = 'Başka başlık'",
    "description = 'Değiştirilmiş açıklama'",
    "location = 'C Blok'",
    "category = 'other'",
    `created_by = '${staff}'`,
    "created_at = '2000-01-01'",
  ])("personel ve admin talebin içeriğini ve sahibini değiştiremez: %s", async (change) => {
    for (const id of [staff, admin]) {
      await scenario(async (tx) => {
        await actAs(tx, id);
        await expect(tx.query(`update public.requests set ${change}`)).rejects.toThrow(/permission denied/);
      });
    }
  });

  it.each([student, userId(99)])("talep öğrenciye veya olmayan kişiye atanamaz (%s)", async (target) => {
    await scenario(async (tx, { own }) => {
      await actAs(tx, staff);
      await expect(
        tx.query("update public.requests set assigned_to = $1 where id = $2", [target, own]),
      ).rejects.toThrow(/yalnızca personele/);
    });
  });

  it("atanan kişi personellikten çıksa da talebin durumu güncellenebilir", async () => {
    await scenario(async (tx, { own }) => {
      await tx.query("update public.requests set assigned_to = $1 where id = $2", [staff, own]);
      await tx.query("update public.profiles set role = 'student' where id = $1", [staff]);
      await actAs(tx, admin);
      const sql = "update public.requests set status = 'progress', assigned_to = $2 where id = $1 returning id";
      expect(await count(tx, sql, [own, staff])).toBe(1);
    });
  });

  it("student kendi talebine kendi adıyla yorum yazar, başkasınınkine yazamaz", async () => {
    await scenario(async (tx, { own, other }) => {
      await actAs(tx, student);
      const add = "insert into public.request_comments (request_id, body) values ($1, 'Teşekkürler')";
      await tx.query(add, [own]);
      await actAsOwner(tx);
      expect(await authorsOf(tx, "Teşekkürler")).toEqual([{ author_id: student }]);
      await actAs(tx, student);
      await expect(tx.query(add, [other])).rejects.toThrow(/row-level security/);
    });
  });

  it.each([staff, admin])("personel ve admin her talebe kendi adıyla yorum yazar (%s)", async (id) => {
    await scenario(async (tx, { own }) => {
      await actAs(tx, id);
      await tx.query("insert into public.request_comments (request_id, body) values ($1, 'Bakıyoruz')", [own]);
      await actAsOwner(tx);
      expect(await authorsOf(tx, "Bakıyoruz")).toEqual([{ author_id: id }]);
    });
  });

  describe.each(everyone)("%s", (_role, id) => {
    it.each([
      ["talep silemez", "delete from public.requests"],
      ["yorumu değiştiremez", "update public.request_comments set body = 'x'"],
      ["yorum silemez", "delete from public.request_comments"],
      [
        "başkası adına yorum yazamaz",
        `insert into public.request_comments (request_id, author_id, body)
         select id, '${otherStudent}', 'Sahte' from public.requests`,
      ],
    ])("%s", async (_name, sql) => {
      await scenario(async (tx) => {
        await actAs(tx, id);
        await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
      });
    });
  });

  it.each([
    "select id from public.requests",
    "select id from public.request_comments",
    "update public.requests set status = 'closed'",
    newRequest,
    `insert into public.request_comments (request_id, body) values ('${userId(1)}', 'Merhaba')`,
  ])("anon reddedilir (%#)", async (sql) => {
    await scenario(async (tx) => {
      await actAs(tx, null);
      await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
    });
  });
});
