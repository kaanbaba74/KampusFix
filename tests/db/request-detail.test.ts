import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { statusTransitions } from "@/features/requests/status-transitions";
import { requestStatuses, type RequestStatus } from "@/lib/db-enums";
import { actAs, actAsOwner, addRequest, addUser, createTestDb, inRollback, userId } from "./test-db";

const student = userId(1);
const otherStudent = userId(2);
const staff = userId(3);
const admin = userId(4);

describe("talep detayı", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  const scenario = (run: (tx: Transaction, ids: { own: string; other: string }) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2);
      await addUser(tx, 3, "staff");
      await addUser(tx, 4, "admin");
      const own = (await addRequest(tx, student)).id;
      const other = (await addRequest(tx, otherStudent)).id;
      await run(tx, { own, other });
    });
  const as = async (tx: Transaction, id: string | null) => {
    await actAsOwner(tx);
    await actAs(tx, id);
  };
  // Geçiş kuralını aşıp istenen başlangıç durumunu kurar.
  const forceStatus = async (tx: Transaction, id: string, status: RequestStatus) => {
    await actAsOwner(tx);
    await tx.exec("alter table public.requests disable trigger user");
    await tx.query("update public.requests set status = $1 where id = $2", [status, id]);
    await tx.exec("alter table public.requests enable trigger user");
  };
  const setStatus = (tx: Transaction, id: string, status: string) =>
    tx.query("update public.requests set status = $1 where id = $2 returning id", [status, id]);
  const comment = (tx: Transaction, id: string, body = "Hâlâ yanmıyor", submission: string | null = null) =>
    tx.query("insert into public.request_comments (request_id, body, submission_id) values ($1, $2, $3)", [id, body, submission]);
  const comments = async (tx: Transaction, id: string, skip = 0, take = 50) =>
    (await tx.query<Record<string, unknown>>("select * from public.get_request_comments($1, $2, $3)", [id, skip, take])).rows;
  const history = async (tx: Transaction, id: string, skip = 0, take = 50) =>
    (await tx.query<Record<string, unknown>>("select * from public.get_request_history($1, $2, $3)", [id, skip, take])).rows;

  describe("durum geçişleri", () => {
    const pairs = requestStatuses.flatMap((from) => requestStatuses.filter((to) => to !== from).map((to) => [from, to] as const));

    it.each(pairs)("%s -> %s: veritabanı ile uygulama aynı kararı verir", async (from, to) => {
      for (const id of [staff, admin]) {
        await scenario(async (tx, { own }) => {
          await forceStatus(tx, own, from);
          await as(tx, id);
          const change = setStatus(tx, own, to);
          if (statusTransitions[from].includes(to)) expect((await change).rows).toHaveLength(1);
          else await expect(change).rejects.toMatchObject({ code: "23514" });
        });
      }
    });

    it("izinsiz geçiş sunucu anahtarıyla da reddedilir", async () => {
      await scenario(async (tx, { own }) => {
        await tx.exec("set local role service_role");
        await expect(setStatus(tx, own, "resolved")).rejects.toThrow(/geçişine izin verilmiyor/);
      });
    });

    it("öğrenci izinli geçişi bile yapamaz, geçmişe kayıt düşmez", async () => {
      await scenario(async (tx, { own }) => {
        await as(tx, student);
        expect((await setStatus(tx, own, "progress")).rows).toEqual([]);
        expect(await history(tx, own)).toEqual([]);
      });
    });

    it.each([student, staff, admin])("geçiş listesi okunamaz ve değiştirilemez (%s)", async (id) => {
      for (const sql of [
        "select * from private.request_status_transitions",
        "insert into private.request_status_transitions values ('closed', 'new')",
      ]) {
        await scenario(async (tx) => {
          await as(tx, id);
          await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
        });
      }
    });
  });

  describe("yorum ekleme", () => {
    it.each([student, staff, admin])("kapalı talebe yazılamaz, çözülmüş talebe yazılır (%s)", async (id) => {
      await scenario(async (tx, { own }) => {
        await forceStatus(tx, own, "resolved");
        await as(tx, id);
        await comment(tx, own);
        await forceStatus(tx, own, "closed");
        await as(tx, id);
        await expect(comment(tx, own)).rejects.toMatchObject({ code: "PT409" });
      });
    });

    it("başkasının talebinin kapalı olduğu hatadan anlaşılmaz", async () => {
      for (const status of ["new", "closed"] as const) {
        await scenario(async (tx, { other }) => {
          await forceStatus(tx, other, status);
          await as(tx, student);
          await expect(comment(tx, other)).rejects.toMatchObject({ code: "42501" });
        });
      }
    });

    it("aynı gönderim numarası ikinci yorumu açmaz; talep sonradan kapansa da hata aynıdır", async () => {
      await scenario(async (tx, { own }) => {
        await as(tx, student);
        await comment(tx, own, "Bir", userId(70));
        await forceStatus(tx, own, "closed");
        await as(tx, student);
        await expect(comment(tx, own, "Bir", userId(70))).rejects.toMatchObject({ code: "23505" });
      });
    });

    it("öğrenci günde 100 yorumdan fazlasını yazamaz; personel sınıra girmez, eski yorum sayılmaz", async () => {
      await scenario(async (tx, { own }) => {
        const add = `insert into public.request_comments (request_id, author_id, body, created_at)
          select $1, $2, 'Yorum', now() - $3::interval from generate_series(1, $4)`;
        await tx.query(add, [own, student, "25 hours", 5]);
        await tx.query(add, [own, student, "1 hour", 99]);
        await tx.query(add, [own, staff, "1 hour", 150]);
        await as(tx, staff);
        await comment(tx, own);
        await as(tx, student);
        await comment(tx, own);
        await expect(comment(tx, own)).rejects.toMatchObject({ code: "PT429" });
      });
    });
  });

  describe("yorum okuma", () => {
    const talk = async (tx: Transaction, id: string) => {
      for (const author of [student, staff, admin]) {
        await as(tx, author);
        await comment(tx, id, `Yazan ${author.at(-1)}`);
        await actAsOwner(tx);
        // Aynı transaction'da now() değişmez; sıra için zaman elle verilir.
        await tx.query("update public.request_comments set created_at = now() - $1::interval where body = $2", [
          `${10 - Number(author.at(-1))} minutes`,
          `Yazan ${author.at(-1)}`,
        ]);
      }
    };
    const authors = (rows: Record<string, unknown>[]) => rows.map((row) => [row.body, row.author_kind, row.author_name]);

    it("öğrenci personelin kimliğini göremez; personel ve yönetici yetkisi kadar ad görür", async () => {
      await scenario(async (tx, { own }) => {
        await talk(tx, own);
        await as(tx, student);
        const seen = await comments(tx, own);
        expect(authors(seen)).toEqual([["Yazan 4", "team", null], ["Yazan 3", "team", null], ["Yazan 1", "self", null]]);
        expect(JSON.stringify(seen)).not.toMatch(new RegExp(`${staff}|${admin}|Kişi`));
        await as(tx, staff);
        expect(authors(await comments(tx, own))).toEqual([["Yazan 4", "team", "Kişi 4"], ["Yazan 3", "self", "Kişi 3"], ["Yazan 1", "owner", null]]);
        await as(tx, admin);
        expect(authors(await comments(tx, own))).toEqual([["Yazan 4", "self", "Kişi 4"], ["Yazan 3", "team", "Kişi 3"], ["Yazan 1", "owner", "Kişi 1"]]);
      });
    });

    it("hesabı silinen yazar: öğrenciye yine ekip, yöneticiye bilinmeyen", async () => {
      await scenario(async (tx, { own }) => {
        await talk(tx, own);
        await tx.query("delete from auth.users where id = $1", [staff]);
        await as(tx, student);
        expect((await comments(tx, own))[1]).toMatchObject({ body: "Yazan 3", author_kind: "team" });
        await as(tx, admin);
        expect((await comments(tx, own))[1]).toMatchObject({ body: "Yazan 3", author_kind: "unknown", author_name: null });
      });
    });

    it.each([
      "select author_id from public.request_comments",
      "select * from public.request_comments",
      "select assigned_to from public.requests",
      "select id from public.requests where assigned_to is not null",
    ])("kimlik numarası doğrudan sorguyla da alınamaz: %s", async (sql) => {
      await scenario(async (tx) => {
        await as(tx, student);
        await expect(tx.query(sql)).rejects.toThrow(/permission denied/);
      });
    });

    it("sayfalar yeniden eskiye gelir; tek istekte en çok 51 satır", async () => {
      await scenario(async (tx, { own }) => {
        await tx.query(
          `insert into public.request_comments (request_id, author_id, body, created_at)
           select $1, $2, 'Yorum ' || n, now() - interval '2 days' + n * interval '1 minute' from generate_series(1, 60) n`,
          [own, student],
        );
        await as(tx, student);
        const bodies = async (skip: number, take: number) => (await comments(tx, own, skip, take)).map(({ body }) => body);
        expect(await bodies(0, 2)).toEqual(["Yorum 60", "Yorum 59"]);
        expect(await bodies(58, 21)).toEqual(["Yorum 2", "Yorum 1"]);
        expect(await bodies(-5, 1000)).toHaveLength(51);
        expect(await bodies(0, -1)).toEqual([]);
      });
    });
  });

  describe("geçmiş", () => {
    const changes = async (tx: Transaction, id: string) => {
      await as(tx, staff);
      await setStatus(tx, id, "progress");
      await tx.query("update public.requests set priority = 'high' where id = $1", [id]);
      await tx.query("update public.requests set assigned_to = $1 where id = $2", [staff, id]);
      await as(tx, admin);
      await setStatus(tx, id, "resolved");
    };

    it("öğrenci yalnızca durum değişikliklerini, kişi bilgisi olmadan görür", async () => {
      await scenario(async (tx, { own }) => {
        await changes(tx, own);
        await as(tx, student);
        const common = { action: "request.status_changed", actor_kind: "team", actor_name: null, changed_at: expect.any(Date) };
        expect(await history(tx, own)).toEqual([
          { ...common, old_value: "progress", new_value: "resolved" },
          { ...common, old_value: "new", new_value: "progress" },
        ]);
        expect((await history(tx, own, 1, 1)).map((row) => row.new_value)).toEqual(["progress"]);
        await expect(tx.query("select id from public.audit_log")).resolves.toMatchObject({ rows: [] });
      });
    });

    it("personel başkasının adını ve atama kaydını göremez, yönetici hepsini görür", async () => {
      await scenario(async (tx, { own }) => {
        await changes(tx, own);
        await as(tx, staff);
        expect((await history(tx, own)).map((row) => [row.new_value, row.actor_kind, row.actor_name])).toEqual([
          ["resolved", "team", null],
          ["progress", "self", null],
        ]);
        await as(tx, admin);
        expect((await history(tx, own)).map((row) => [row.action, row.old_value, row.new_value, row.actor_kind, row.actor_name])).toEqual([
          ["request.status_changed", "progress", "resolved", "self", "Kişi 4"],
          ["request.assignee_changed", null, "Kişi 3", "team", "Kişi 3"],
          ["request.priority_changed", "normal", "high", "team", "Kişi 3"],
          ["request.status_changed", "new", "progress", "team", "Kişi 3"],
        ]);
      });
    });

    it("silinen hesap: öğrenciye ekip, yöneticiye bilinmeyen; atanan adı boş gelir", async () => {
      await scenario(async (tx, { own }) => {
        await changes(tx, own);
        await actAsOwner(tx);
        await tx.query("delete from auth.users where id = $1", [staff]);
        await as(tx, student);
        expect((await history(tx, own))[1]).toMatchObject({ actor_kind: "team" });
        await as(tx, admin);
        const rows = await history(tx, own);
        expect(rows.find(({ action, new_value }) => action === "request.assignee_changed" && new_value === "")).toMatchObject({
          actor_kind: "unknown",
          actor_name: null,
        });
      });
    });
  });

  it("başka öğrenci, profilsiz hesap ve olmayan talep boş döner; anon çağıramaz", async () => {
    await scenario(async (tx, { own }) => {
      await as(tx, student);
      await comment(tx, own);
      await as(tx, staff);
      await setStatus(tx, own, "progress");
      for (const id of [otherStudent, userId(99)]) {
        await as(tx, id);
        expect([await comments(tx, own), await history(tx, own)]).toEqual([[], []]);
      }
      await as(tx, admin);
      expect([await comments(tx, userId(98)), await history(tx, userId(98))]).toEqual([[], []]);
    });
    for (const read of [comments, history]) {
      await scenario(async (tx, { own }) => {
        await as(tx, null);
        await expect(read(tx, own)).rejects.toThrow(/permission denied/);
      });
    }
  });
});
