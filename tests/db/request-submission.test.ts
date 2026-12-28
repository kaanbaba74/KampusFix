import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actAs, actAsOwner, addUser, createTestDb, inRollback, userId } from "./test-db";

const student = userId(1);
const otherStudent = userId(2);
const dailyLimit = 20;

const add = (tx: Transaction, submissionId: string | null, text = "Lamba yanmıyor") =>
  tx.query(
    `insert into public.requests (title, description, location, category, priority, submission_id)
     values ($1, $1, $1, 'electrical', 'normal', $2)`,
    [text, submissionId],
  );
const fill = async (tx: Transaction, count: number) => {
  for (let n = 1; n <= count; n++) await add(tx, userId(100 + n));
};

describe("talep gönderimi", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  const asStudent = (run: (tx: Transaction) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2);
      await actAs(tx, student);
      await run(tx);
    });

  it("aynı gönderim numarası ikinci talep açmaz", async () => {
    await asStudent(async (tx) => {
      await add(tx, userId(50));
      await expect(add(tx, userId(50))).rejects.toMatchObject({ code: "23505" });
    });
  });

  it("başka öğrencinin aynı numarası ve numarasız talepler çakışmaz", async () => {
    await asStudent(async (tx) => {
      await add(tx, userId(50));
      await add(tx, null);
      await add(tx, null);
      await actAs(tx, otherStudent);
      await add(tx, userId(50));
      await actAsOwner(tx);
      expect((await tx.query("select id from public.requests")).rows).toHaveLength(4);
    });
  });

  it("24 saatte yirmi birinci talep reddedilir", async () => {
    await asStudent(async (tx) => {
      await fill(tx, dailyLimit);
      await expect(add(tx, userId(50))).rejects.toMatchObject({ code: "PT429" });
    });
  });

  it("tek istekte toplu ekleme de sınırı aşamaz", async () => {
    await asStudent(async (tx) => {
      await expect(
        tx.exec(`insert into public.requests (title, description, location, category)
                 select 'Toplu talep', 'Toplu talep denemesi', 'A Blok', 'other' from generate_series(1, 21)`),
      ).rejects.toMatchObject({ code: "PT429" });
    });
  });

  it("sınır doluyken tekrar gönderim yine çift gönderim sayılır", async () => {
    await asStudent(async (tx) => {
      await fill(tx, dailyLimit);
      await expect(add(tx, userId(101))).rejects.toMatchObject({ code: "23505" });
    });
  });

  it("sınır kişiye özeldir ve eski talepler sayılmaz", async () => {
    await asStudent(async (tx) => {
      await fill(tx, dailyLimit);
      await actAs(tx, otherStudent);
      await add(tx, null);
      await actAsOwner(tx);
      await tx.query("update public.requests set created_at = now() - interval '25 hours' where created_by = $1", [student]);
      await actAs(tx, student);
      await add(tx, userId(50));
    });
  });

  it("SQL ve HTML metni olduğu gibi saklanır", async () => {
    await asStudent(async (tx) => {
      const text = `<img src=x onerror=alert(1)> '); drop table public.requests; --`;
      await add(tx, null, text);
      expect((await tx.query("select title, description, location from public.requests")).rows).toEqual([
        { title: text, description: text, location: text },
      ]);
    });
  });
});
