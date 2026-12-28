import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "@/app/panel/talepler/[id]/foto/route";
import { signIn } from "@/features/auth/actions";
import { createRequest } from "@/features/requests/actions";
import { requestMessages } from "@/features/requests/messages";
import { maxPhotoBytes, photoMessages } from "@/features/requests/photo-rules";
import { fakeSecretKey, startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";
import { file, picture, pictureWithExif } from "./photos";

const background: Promise<unknown>[] = [];
vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ after: (task: () => Promise<unknown>) => background.push(task()) }));

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
const storagePath = "/storage/v1/object/request-photos";
const created = { to: "/panel/talepler?bildirim=talep-acildi" };
const valid = {
  category: "electrical",
  location: "A Blok 2. kat",
  title: "Lamba yanmıyor",
  description: "Koridordaki lamba iki gündür yanmıyor.",
  priority: "high",
};
let fake: FakeSupabase;
let me: string;
let other: string;
let photo: File;
let submissionId: string;
let log: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
  other = fake.addUser("baskasi@example.test", password).id;
  photo = file(await picture());
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", fakeSecretKey);
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.state.signedLifetimes.length = 0;
  fake.requests.length = 0;
  fake.photos.length = 0;
  fake.files.clear();
  fake.roles.clear();
  jar.clear();
  submissionId = randomUUID();
});
afterEach(async () => {
  await Promise.all(background.splice(0));
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function login(role = "student") {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
  fake.state.calls.length = 0;
}
function send(chosen: File | string = photo, fields: Record<string, string> = {}) {
  const data = form({ ...valid, submissionId, ...fields });
  data.set("photo", chosen);
  return createRequest({ submissionId: "" }, data);
}
const wrote = () => fake.state.calls.some(({ path }) => /request_photos|storage/.test(path));
const nothingLeft = () => expect([fake.requests, fake.photos, [...fake.files]]).toEqual([[], [], []]);
/** Deposu dolu, eski bir fotoğraf; talebe bağlı değil */
function addOldPhoto() {
  const id = randomUUID();
  fake.photos.push({ id, owner_id: other, source_hash: "a".repeat(64), created_at: new Date(Date.now() - 7_200_000).toISOString() });
  fake.files.set(`${id}.webp`, Buffer.from("eski"));
  return id;
}

describe("fotoğraflı talep", () => {
  it("fotoğrafı temizleyip rastgele adla saklar ve talebe bağlar", async () => {
    await login();
    await expect(send(file(await pictureWithExif(), "../../ayse-evim.jpg"))).rejects.toMatchObject(created);
    const [{ id, owner_id }] = fake.photos;
    expect(owner_id).toBe(me);
    expect(fake.requests).toMatchObject([{ ...valid, created_by: me, photo_id: id }]);
    expect([...fake.files.keys()]).toEqual([`${id}.webp`]);
    expect((await sharp(fake.files.get(`${id}.webp`)).metadata()).exif).toBeUndefined();
    expect(JSON.stringify(fake.state.calls)).not.toContain("ayse");
  });

  it.each(["", "undefined"])("dosya seçilmemişse (%j) fotoğrafsız açar; sunucu anahtarı gerekmez", async (name) => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    await login();
    await expect(send(new File([], name))).rejects.toMatchObject(created);
    expect(fake.requests).toMatchObject([{ photo_id: null }]);
    expect(wrote()).toBe(false);
  });

  it("oturumsuz yükleme girişe yönlenir, hiçbir şey yazmaz", async () => {
    fake.state.calls.length = 0;
    await expect(send()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    expect(fake.state.calls).toEqual([]);
  });

  it.each(["staff", "admin"])("%s fotoğraf yükleyemez", async (role) => {
    await login(role);
    await expect(send()).rejects.toThrow(NotFoundError);
    expect(wrote()).toBe(false);
  });

  it.each([
    ["büyük", () => file(new Uint8Array(maxPhotoBytes + 1)), photoMessages.tooLarge],
    ["SVG", () => file("<svg/>", "x.svg", "image/svg+xml"), photoMessages.wrongType],
    ["uzantısı değişmiş", () => file("MZ program", "x.jpg"), photoMessages.wrongType],
    ["bozuk", () => file(new Uint8Array([0xff, 0xd8, 0xff, 1, 2])), photoMessages.unreadable],
  ])("%s dosya reddedilir; talep açılmaz, yazılanlar korunur", async (_name, make, photoError) => {
    await login();
    expect(await send(make())).toEqual({ submissionId, values: valid, message: requestMessages.checkFields, photoError });
    expect(wrote()).toBe(false);
    nothingLeft();
  });

  it("alan ve fotoğraf hatalarını birlikte bildirir", async () => {
    await login();
    const state = await send(file("GIF89a", "x.gif", "image/gif"), { title: "" });
    expect(state).toMatchObject({ photoError: photoMessages.wrongType, fieldErrors: { title: expect.any(String) } });
  });

  it.each([
    ["dosya yerine metin", { photo: "x" }],
    ["photo_id", { photo_id: randomUUID() }],
  ])("%s gelirse form reddedilir", async (_name, fields) => {
    await login();
    const data = form({ ...valid, submissionId, ...fields });
    expect(await createRequest({ submissionId: "" }, data)).toMatchObject({ message: requestMessages.invalidForm });
    nothingLeft();
  });
});

describe("çift gönderim ve yarım yükleme", () => {
  it("aynı anda gelen aynı form tek talep ve tek dosya bırakır", async () => {
    await login();
    const results = await Promise.allSettled([send(), send(), send()]);
    for (const result of results) expect(result).toMatchObject({ status: "rejected", reason: created });
    expect(fake.requests).toHaveLength(1);
    expect(fake.photos.map(({ id }) => id)).toEqual([fake.requests[0].photo_id]);
    expect([...fake.files.keys()]).toEqual([`${fake.requests[0].photo_id}.webp`]);
  });

  it("aynı numarayla başka fotoğraf sessizce kaybolmaz", async () => {
    await login();
    await expect(send()).rejects.toMatchObject(created);
    expect(await send(file(await picture("png"), "x.png", "image/png"))).toMatchObject({ message: requestMessages.usedForm });
    expect(await send(new File([], ""))).toMatchObject({ message: requestMessages.usedForm });
    expect(fake.files.size).toBe(1);
  });

  it.each([
    ["kayıt", "/rest/v1/request_photos"],
    ["dosya", storagePath],
  ])("%s yazılamazsa talep açılmaz; aynı formla tekrar denenebilir", async (_name, path) => {
    await login();
    fake.state.failNext = { path, status: 500, code: "XX000" };
    expect(await send()).toEqual({ submissionId, values: valid, message: requestMessages.photoUnavailable });
    expect([fake.requests.length, fake.files.size]).toEqual([0, 0]);
    await expect(send()).rejects.toMatchObject(created);
    expect(fake.requests).toHaveLength(1);
  });

  it("sunucu anahtarı yoksa talep açılmaz, anahtarın adı kullanıcıya görünmez", async () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    await login();
    expect(await send()).toMatchObject({ message: requestMessages.photoUnavailable });
    nothingLeft();
  });

  it.each([
    ["XX000", requestMessages.unavailable],
    ["PT429", requestMessages.dailyLimit],
  ])("talep kaydedilemezse (%s) yüklenen fotoğraf silinir", async (code, message) => {
    await login();
    fake.state.failNext = { path: "/rest/v1/requests", status: 500, code };
    expect(await send()).toMatchObject({ message });
    nothingLeft();
  });

  it("talebin yanıtı kaybolursa fotoğrafı silinmez, tekrar gönderim başarı sayılır", async () => {
    await login();
    fake.state.loseNextInsertReply = true;
    expect(await send()).toMatchObject({ message: requestMessages.unavailable });
    const photoId = fake.requests[0].photo_id;
    await expect(send()).rejects.toMatchObject(created);
    expect(fake.requests).toHaveLength(1);
    expect([...fake.files.keys()]).toEqual([`${photoId}.webp`]);
  });

  it("yeni yükleme, bir saatten eski sahipsiz dosyaları siler; talebe bağlı olana dokunmaz", async () => {
    addOldPhoto();
    const linked = addOldPhoto();
    fake.addRequest(other, 1, { photo_id: linked });
    await login();
    await expect(send()).rejects.toMatchObject(created);
    await Promise.all(background);
    expect([...fake.files.keys()].sort()).toEqual([linked, fake.requests[1].photo_id].map((id) => `${id}.webp`).sort());
    expect(fake.photos).toHaveLength(2);
  });

  it("dosya silinemezse kaydı da kalır, sonraki temizlikte yeniden denenir", async () => {
    const { removeStalePhotos } = await import("@/features/requests/photo-storage");
    addOldPhoto();
    fake.state.failNext = { path: storagePath, status: 500, code: "XX000" };
    await removeStalePhotos();
    expect(fake.photos).toHaveLength(1);
    await removeStalePhotos();
    nothingLeft();
  });

  it("loga dosya adı, içerik veya anahtar yazılmaz", async () => {
    await login();
    log.mockClear();
    fake.state.failNext = { path: storagePath, status: 500, code: "XX000" };
    await send(file(await picture(), "gizli-ad.jpg"));
    const lines = log.mock.calls.flat().map(String).join("\n");
    expect(lines).toContain('"event":"photos.store"');
    expect(lines).not.toMatch(/gizli-ad|sb_secret|Lamba/);
  });
});

describe("yükleme sınırı", () => {
  it("on birinci fotoğraf açılmadan reddedilir; fotoğrafsız talep yine açılır", async () => {
    await login();
    const broken = file(new Uint8Array([0xff, 0xd8, 0xff, 1, 2]));
    for (let n = 0; n < 10; n++) expect(await send(broken)).toMatchObject({ photoError: photoMessages.unreadable });
    expect(await send()).toMatchObject({ message: requestMessages.tooManyPhotos, values: valid });
    nothingLeft();
    await expect(send(new File([], ""))).rejects.toMatchObject(created);
  });

  it("altıncı fotoğraflı talep yüklenmez; beşincinin tekrarı başarı sayılır", async () => {
    await login();
    for (let n = 0; n < 5; n++) {
      submissionId = randomUUID();
      await expect(send()).rejects.toMatchObject(created);
    }
    await expect(send()).rejects.toMatchObject(created);
    submissionId = randomUUID();
    expect(await send()).toMatchObject({ message: requestMessages.tooManyRequests });
    expect(fake.files.size).toBe(5);
  });
});

describe("fotoğraf adresi", () => {
  const open = (id: string) => GET(new Request("http://localhost/"), { params: Promise.resolve({ id }) });
  function addPhotoRequest(owner: string, n = 1) {
    const id = addOldPhoto();
    return fake.addRequest(owner, n, { photo_id: id });
  }

  it("sahibi 60 saniyelik imzalı adrese yönlenir; yanıt önbelleğe alınmaz", async () => {
    await login();
    const response = await open(addPhotoRequest(me).id);
    expect(response.status).toBe(302);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(fake.state.signedLifetimes).toEqual([60]);
    const image = await fetch(response.headers.get("location")!);
    expect([image.status, await image.text()]).toEqual([200, "eski"]);
  });

  it("başka öğrencinin fotoğrafı bulunamadı görünür, imza istenmez", async () => {
    await login();
    await expect(open(addPhotoRequest(other).id)).rejects.toThrow(NotFoundError);
    expect(fake.state.calls.some(({ path }) => path.includes("/sign/"))).toBe(false);
  });

  it.each(["staff", "admin"])("%s her talebin fotoğrafını açabilir", async (role) => {
    await login(role);
    expect((await open(addPhotoRequest(other).id)).status).toBe(302);
  });

  it("oturumsuz istek girişe yönlenir", async () => {
    await expect(open(addPhotoRequest(me).id)).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
  });

  it("rolü bilinmeyen, bozuk kimlik, olmayan talep ve fotoğrafsız talep bulunamadı görünür", async () => {
    const request = addPhotoRequest(me);
    await login("bilinmeyen");
    await expect(open(request.id)).rejects.toThrow(NotFoundError);
    await login();
    await expect(open("1' or '1'='1")).rejects.toThrow(NotFoundError);
    await expect(open(randomUUID())).rejects.toThrow(NotFoundError);
    await expect(open(fake.addRequest(me, 2).id)).rejects.toThrow(NotFoundError);
  });
});
