import { readFileSync } from "node:fs";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";
import type { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, expect, it } from "vitest";
import { backupSql, restoreSql, tables } from "../../scripts/backup-sql.mjs";
import { actAs, actAsOwner, addUser, createTestDb, inRollback, userId } from "./test-db";

type Backup = Record<string, Record<string, unknown>[]>;
const read = async (db: Pick<PGlite, "query">) => (await db.query<{ yedek: Backup }>(backupSql)).rows[0].yedek;

// Hesap servisinin kimlik tablosu, gerçek projedeki gibi veritabanının hesapladığı bir kolonla eklenir.
async function createDb() {
  const db = await createTestDb();
  await db.exec(`create table auth.identities (id uuid primary key, user_id uuid references auth.users (id), identity_data jsonb,
    email text generated always as (lower(identity_data ->> 'email')) stored)`);
  return db;
}

let source: PGlite;
let target: PGlite;
let backup: Backup;
beforeAll(async () => {
  [source, target] = await Promise.all([createDb(), createDb()]);
  await source.transaction(async (tx) => {
    await addUser(tx, 1);
    await addUser(tx, 2, "staff");
    await tx.query("insert into auth.identities (id, user_id, identity_data) values ($1, $1, $2)", [
      userId(1),
      { email: "Kisi1@example.test" },
    ]);
    await tx.query("insert into public.request_photos (id, owner_id, source_hash) values ($1, $2, $3)", [
      userId(70),
      userId(1),
      "a".repeat(64),
    ]);
    await actAs(tx, userId(1));
    await tx.query(
      "insert into public.requests (title, description, location, category, photo_id) values ($1, $2, 'A Blok', 'electrical', $3)",
      ["Tırnak ' ve $yedek$ ile $geri$", 'Satır\nsonu, "tırnak" ve \\ işareti', userId(70)],
    );
    await actAs(tx, userId(2));
    await tx.query("update public.requests set status = 'progress', assigned_to = $1", [userId(2)]);
    await tx.query("insert into public.request_comments (request_id, body) select id, 'Bakıyoruz 🔧' from public.requests");
    await actAsOwner(tx);
  });
  backup = await read(source);
});
afterAll(() => Promise.all([source?.close(), target?.close()]));

it("yedek public şemasındaki bütün tabloları içerir", async () => {
  const { rows } = await source.query<{ name: string }>("select 'public.' || tablename as name from pg_tables where schemaname = 'public'");
  expect(tables.filter((table) => table.startsWith("public.")).sort()).toEqual(rows.map(({ name }) => name).sort());
  for (const table of tables) expect(backup[table].length, table).toBeGreaterThan(0);
});

it("boş veritabanına geri yazılan veri birebir aynıdır; fazladan profil, bildirim veya denetim kaydı oluşmaz", async () => {
  await inRollback(target, async (tx) => {
    await tx.exec(restoreSql(backup));
    expect(await read(tx)).toEqual(backup);
  });
});

it("geri yüklemeden sonra kurallar ve trigger'lar çalışır", async () => {
  await inRollback(target, async (tx) => {
    await tx.exec(restoreSql(backup));
    await addUser(tx, 3);
    await actAs(tx, userId(3));
    expect((await tx.query("select id from public.requests")).rows).toEqual([]);
    await actAs(tx, userId(2));
    await tx.query("update public.requests set status = 'resolved'");
    await actAsOwner(tx);
    // Numara sayacı da ilerlemiş olmalı; yoksa yeni denetim kaydı eskisiyle çakışırdı.
    const { rows } = await tx.query<{ count: number }>("select count(*)::int as count from public.audit_log");
    expect(rows[0].count).toBeGreaterThan(backup["public.audit_log"].length);
  });
});

it("dolu veritabanına yazmaz, eksik yedeği kabul etmez", async () => {
  await expect(source.exec(restoreSql(backup))).rejects.toThrow(/boş değil/);
  expect(await read(source)).toEqual(backup);
  expect(() => restoreSql({ ...backup, "public.requests": undefined })).toThrow("public.requests");
});

// Gerçek bir yedeğin geri yüklenebildiğini bellekteki boş veritabanında dener (docs/YEDEKLEME.md). Yalnızca sayı karşılaştırır.
if (process.env.YEDEK) {
  it("YEDEK klasöründeki gerçek yedek geri yüklenir, kaybolan satır olmaz", async () => {
    const real: Backup = JSON.parse(readFileSync(join(process.env.YEDEK!, "veri.json"), "utf8"));
    const counts = (data: Backup) => Object.fromEntries(tables.map((table) => [table, data[table].length]));
    await inRollback(target, async (tx) => {
      await tx.exec(restoreSql(real));
      const restored = await read(tx);
      expect(counts(restored)).toEqual(counts(real));
      // Fark çıkarsa yalnızca tablo adı yazılır; satırlar kişisel veri taşır. Satır ve alan sırası önemsizdir.
      const rows = (data: Backup, table: string) => new Map(data[table].map((row) => [row.id, row]));
      const changed = tables.filter((table) => table.startsWith("public.") && !isDeepStrictEqual(rows(restored, table), rows(real, table)));
      expect(changed).toEqual([]);
    });
  });
}
