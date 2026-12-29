import type { PGlite, Transaction } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { actAs, actAsOwner, addUser, createTestDb, inRollback, userId } from "./test-db";

const student = userId(1);
const otherStudent = userId(2);
const staff = userId(3);
const admin = userId(4);
const photo = userId(70);
const otherPhoto = userId(71);
const hash = "a".repeat(64);

const addPhoto = (tx: Transaction, id: string, owner: string, age = "0 minutes") =>
  tx.query("insert into public.request_photos (id, owner_id, source_hash, created_at) values ($1, $2, $3, now() - $4::interval)", [
    id,
    owner,
    hash,
    age,
  ]);
const addFile = (tx: Transaction, name: string) =>
  tx.query("insert into storage.objects (bucket_id, name) values ('request-photos', $1)", [name]);
const addRequest = (tx: Transaction, photoId: string | null) =>
  tx.query(
    `insert into public.requests (title, description, location, category, photo_id)
     values ('Lamba yanmıyor', 'Koridordaki lamba yanmıyor.', 'A Blok', 'electrical', $1)`,
    [photoId],
  );
const visibleFiles = async (tx: Transaction) =>
  (await tx.query<{ name: string }>("select name from storage.objects order by name")).rows.map(({ name }) => name);
const stale = async (tx: Transaction) =>
  (await tx.query<{ id: string }>("select stale_request_photos as id from public.stale_request_photos()")).rows.map(({ id }) => id);

describe("talep fotoğrafları", () => {
  let db: PGlite;
  beforeAll(async () => {
    db = await createTestDb();
  });
  afterAll(() => db?.close());

  const run = (test: (tx: Transaction) => Promise<void>) =>
    inRollback(db, async (tx) => {
      await addUser(tx, 1);
      await addUser(tx, 2);
      await addUser(tx, 3, "staff");
      await addUser(tx, 4, "admin");
      await addPhoto(tx, photo, student);
      await addPhoto(tx, otherPhoto, otherStudent);
      await test(tx);
    });

  it("depo özeldir, yalnızca 3 MB'a kadar WebP alır", async () => {
    const { rows } = await db.query("select public, file_size_limit, allowed_mime_types from storage.buckets");
    expect(rows).toEqual([{ public: false, file_size_limit: 3 * 1024 * 1024, allowed_mime_types: ["image/webp"] }]);
  });

  it("öğrenci kendi fotoğrafını talebine bağlar; aynı fotoğraf ikinci talebe bağlanamaz", async () => {
    await run(async (tx) => {
      await actAs(tx, student);
      await addRequest(tx, photo);
      await expect(addRequest(tx, photo)).rejects.toMatchObject({ code: "23505" });
    });
  });

  it.each([
    ["başkasının fotoğrafı", otherPhoto],
    ["olmayan fotoğraf", userId(99)],
  ])("%s talebe bağlanamaz", async (_name, id) => {
    await run(async (tx) => {
      await actAs(tx, student);
      await expect(addRequest(tx, id)).rejects.toThrow(/row-level security/);
    });
  });

  it("30 dakikadan eski, bağlanmamış fotoğraf artık bağlanamaz", async () => {
    await run(async (tx) => {
      await addPhoto(tx, userId(72), student, "31 minutes");
      await actAs(tx, student);
      await expect(addRequest(tx, userId(72))).rejects.toThrow(/row-level security/);
    });
  });

  it("fotoğraf sonradan değiştirilemez", async () => {
    await run(async (tx) => {
      await actAs(tx, staff);
      await expect(tx.query("update public.requests set photo_id = null")).rejects.toMatchObject({ code: "42501" });
    });
  });

  it("dosyayı talebin sahibi, personel ve yönetici görür; başka öğrenci ve bağlanmamış dosyanın sahibi göremez", async () => {
    await run(async (tx) => {
      await addFile(tx, `${photo}.webp`);
      await addFile(tx, `${otherPhoto}.webp`);
      await addFile(tx, "bozuk-ad.webp");
      await actAs(tx, student);
      await addRequest(tx, photo);
      for (const viewer of [student, staff, admin]) {
        await actAs(tx, viewer);
        expect(await visibleFiles(tx)).toEqual([`${photo}.webp`]);
      }
      await actAs(tx, otherStudent, { user_role: "admin" });
      expect(await visibleFiles(tx)).toEqual([]);
    });
  });

  it("oturumsuz kullanıcı dosya göremez", async () => {
    await run(async (tx) => {
      await addFile(tx, `${photo}.webp`);
      await actAs(tx, null);
      expect(await visibleFiles(tx)).toEqual([]);
    });
  });

  it.each([
    ["öğrenci", student],
    ["personel", staff],
    ["yönetici", admin],
    ["oturumsuz", null],
  ])("%s depoya doğrudan dosya yükleyemez", async (_name, id) => {
    await run(async (tx) => {
      await actAs(tx, id);
      await expect(addFile(tx, `${photo}.webp`)).rejects.toThrow(/row-level security/);
    });
  });

  it("kullanıcı dosyayı silemez ve adını değiştiremez", async () => {
    await run(async (tx) => {
      await addFile(tx, `${photo}.webp`);
      await actAs(tx, student);
      await addRequest(tx, photo);
      expect((await tx.query("delete from storage.objects")).affectedRows).toBe(0);
      expect((await tx.query("update storage.objects set name = 'x'")).affectedRows).toBe(0);
    });
  });

  it.each([student, staff, admin, null])("fotoğraf kayıtları kullanıcıya kapalı (%s)", async (id) => {
    await run(async (tx) => {
      await actAs(tx, id);
      await expect(tx.query("select id from public.request_photos")).rejects.toMatchObject({ code: "42501" });
    });
  });

  it("temizlik listesi yalnızca bir saatten eski ve bağlanmamış fotoğrafları verir", async () => {
    await run(async (tx) => {
      await addPhoto(tx, userId(72), student, "61 minutes");
      await actAs(tx, student);
      await addRequest(tx, photo);
      await actAsOwner(tx);
      await tx.query("update public.request_photos set created_at = now() - interval '2 hours' where id = $1", [photo]);
      await tx.exec("set local role service_role");
      expect(await stale(tx)).toEqual([userId(72)]);
      // Talep silinirse fotoğrafı da temizliğe girer.
      await tx.exec("delete from public.requests");
      expect(await stale(tx)).toEqual([photo, userId(72)]);
    });
  });

  // Kapanma gününü denetim kaydı belirler; test o kaydın tarihini geriye alır.
  const closeRequest = async (tx: Transaction, daysAgo: number) => {
    await actAs(tx, student);
    await addRequest(tx, photo);
    await actAsOwner(tx);
    await tx.exec("update public.requests set status = 'closed'");
    await tx.query("update public.audit_log set created_at = now() - make_interval(days => $1)", [daysAgo]);
  };
  const release = async (tx: Transaction) => {
    await tx.exec("set local role service_role");
    return (await tx.query<{ count: number }>("select public.release_expired_photos() as count")).rows[0].count;
  };

  it("kapanalı 90 günü geçen talebin fotoğrafı ayrılır; talep kalır, dosya temizlik listesine girer", async () => {
    await run(async (tx) => {
      await closeRequest(tx, 91);
      await tx.query("update public.request_photos set created_at = now() - interval '100 days' where id = $1", [photo]);
      expect(await release(tx)).toBe(1);
      expect((await tx.query("select status, photo_id from public.requests")).rows).toEqual([{ status: "closed", photo_id: null }]);
      expect(await stale(tx)).toEqual([photo]);
      expect(await release(tx)).toBe(0);
    });
  });

  it.each([
    ["90 günü dolmamış", 89, ""],
    ["yeniden açılmış", 91, "update public.requests set status = 'progress'"],
    ["denetim kaydı olmayan", 91, "delete from public.audit_log"],
    // Eski kapanış değil, son kapanış sayılır.
    ["yeniden açılıp yeni kapanmış", 91, "update public.requests set status = 'progress'; update public.requests set status = 'closed'"],
  ])("%s talebin fotoğrafına dokunulmaz", async (_name, days, change) => {
    await run(async (tx) => {
      await closeRequest(tx, days);
      if (change) await tx.exec(change);
      expect(await release(tx)).toBe(0);
      expect((await tx.query("select photo_id from public.requests")).rows).toEqual([{ photo_id: photo }]);
    });
  });

  it("kapandıktan sonraki öncelik değişikliği süreyi uzatmaz", async () => {
    await run(async (tx) => {
      await closeRequest(tx, 91);
      await tx.exec("update public.requests set priority = 'high'");
      expect(await release(tx)).toBe(1);
    });
  });

  it("talebe bağlı fotoğrafın kaydı silinemez", async () => {
    await run(async (tx) => {
      await actAs(tx, student);
      await addRequest(tx, photo);
      await actAsOwner(tx);
      await expect(tx.query("delete from public.request_photos where id = $1", [photo])).rejects.toMatchObject({ code: "23503" });
    });
  });
});
