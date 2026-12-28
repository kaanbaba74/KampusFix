import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { getOwnRequestOverview, getOwnRequestPage } from "@/features/requests/own-requests";
import { parseRequestFilter } from "@/features/requests/request-filter";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
let fake: FakeSupabase;
let me: string;
let other: string;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
  other = fake.addUser("baskasi@example.test", password).id;
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  fake.state.failNext = null;
  fake.requests.length = 0;
  fake.roles.clear();
  jar.clear();
});
afterEach(() => vi.unstubAllEnvs());

async function login(role = "student") {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
}
const titles = (rows: { title: string }[]) => rows.map(({ title }) => title);

describe("öğrencinin kendi talepleri", () => {
  it("oturum yoksa girişe yönlendirir", async () => {
    await expect(getOwnRequestPage({ page: 1 })).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    await expect(getOwnRequestOverview()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
  });

  it.each(["staff", "admin"])("%s bu listeyi açamaz", async (role) => {
    await login(role);
    await expect(getOwnRequestPage({ page: 1 })).rejects.toThrow(NotFoundError);
    await expect(getOwnRequestOverview()).rejects.toThrow(NotFoundError);
  });

  it("başkasının talebi, adrese kimliği yazılsa bile gelmez", async () => {
    fake.addRequest(me, 1);
    fake.addRequest(other, 2);
    fake.addRequest(other, 3, { status: "closed" });
    await login();
    const filter = parseRequestFilter({ created_by: other, user_id: other, id: other, role: "admin" });
    expect(titles((await getOwnRequestPage(filter)).requests)).toEqual(["Talep 1"]);
    // Tipi aşan bir çağrı da sahibi değiştiremez.
    const forged = { page: 1, created_by: other, userId: other };
    expect(titles((await getOwnRequestPage(forged)).requests)).toEqual(["Talep 1"]);
    const overview = await getOwnRequestOverview();
    expect(titles(overview.open)).toEqual(["Talep 1"]);
    expect(overview).toMatchObject({ openCount: 1, finished: [] });
  });

  it("20'şerli sayfalar, yeniden eskiye sıralar", async () => {
    for (let n = 1; n <= 41; n++) fake.addRequest(me, n);
    await login();
    const first = await getOwnRequestPage({ page: 1 });
    expect(first.requests).toHaveLength(20);
    expect(first.requests[0].title).toBe("Talep 41");
    expect(first.hasNext).toBe(true);
    const third = await getOwnRequestPage({ page: 3 });
    expect(titles(third.requests)).toEqual(["Talep 1"]);
    expect(third.hasNext).toBe(false);
    expect(await getOwnRequestPage({ page: 4 })).toEqual({ requests: [], hasNext: false });
  });

  it("tam dolu son sayfada sonraki sayfa göstermez", async () => {
    for (let n = 1; n <= 20; n++) fake.addRequest(me, n);
    await login();
    expect((await getOwnRequestPage({ page: 1 })).hasNext).toBe(false);
  });

  it("duruma göre süzer", async () => {
    fake.addRequest(me, 1);
    fake.addRequest(me, 2, { status: "progress" });
    await login();
    expect(titles((await getOwnRequestPage({ status: "progress", page: 1 })).requests)).toEqual(["Talep 2"]);
    expect((await getOwnRequestPage({ status: "closed", page: 1 })).requests).toEqual([]);
  });

  it("özet: açık ve sonuçlananları ayırır, en son güncellenen 5 kaydı ve açık sayısını verir", async () => {
    for (let n = 1; n <= 7; n++) fake.addRequest(me, n, { status: n % 2 ? "new" : "progress" });
    fake.addRequest(me, 8, { status: "resolved" });
    fake.addRequest(me, 9, { status: "closed" });
    fake.requests[0].updated_at = "2026-12-01T00:00:00Z";
    await login();
    const { open, openCount, finished } = await getOwnRequestOverview();
    expect(titles(open)).toEqual(["Talep 1", "Talep 7", "Talep 6", "Talep 5", "Talep 4"]);
    expect(openCount).toBe(7);
    expect(titles(finished)).toEqual(["Talep 9", "Talep 8"]);
  });

  it("açıklama ve sahip kimliği listeye taşınmaz", async () => {
    fake.addRequest(me, 1);
    await login();
    const [row] = (await getOwnRequestPage({ page: 1 })).requests;
    expect(Object.keys(row).sort()).toEqual(
      ["category", "created_at", "id", "location", "photo_id", "status", "title", "updated_at"].sort(),
    );
  });

  it("okuma hatası boş liste gibi gösterilmez", async () => {
    await login();
    fake.state.failNext = { path: "/rest/v1/requests", status: 403, code: "42501" };
    await expect(getOwnRequestPage({ page: 1 })).rejects.toThrow("Talepler okunamadı (42501)");
  });
});
