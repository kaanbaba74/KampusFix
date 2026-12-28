import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { changeRequestStatus } from "@/features/requests/change-request-status";
import { getRequestComments, getRequestDetail, getRequestHistory } from "@/features/requests/request-detail";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
const path = "/rest/v1/requests";
let fake: FakeSupabase;
let me: string;
let other: string;
let log: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
  other = fake.addUser("baskasi@example.test", password).id;
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.requests.length = 0;
  fake.comments.length = 0;
  fake.history.length = 0;
  fake.roles.clear();
  jar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function login(role = "student") {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
  fake.state.calls.length = 0;
}
const readers = [
  ["detay", (id: string) => getRequestDetail(id)],
  ["yorumlar", (id: string) => getRequestComments(id, 1)],
  ["geçmiş", (id: string) => getRequestHistory(id, 1)],
] as const;
function addComments(request_id: string, count: number) {
  for (let n = 1; n <= count; n++) {
    const created_at = new Date(Date.UTC(2026, 9, 1, 0, n)).toISOString();
    fake.comments.push({ id: randomUUID(), request_id, author_id: other, body: `Yorum ${n}`, submission_id: null, created_at });
  }
}

describe.each(readers)("%s okuma", (_name, read) => {
  it("oturum yoksa girişe yönlendirir", async () => {
    await expect(read(fake.addRequest(me, 1).id)).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
  });

  it("başkasının, olmayan ve bozuk kimlikli talep ile bilinmeyen rol aynı sonucu alır", async () => {
    const mine = fake.addRequest(me, 1).id;
    const theirs = fake.addRequest(other, 2).id;
    await login();
    for (const id of [theirs, randomUUID(), "1' or '1'='1", ""]) await expect(read(id)).rejects.toThrow(NotFoundError);
    // Talep görünmüyorsa yorum ve geçmiş hiç istenmez.
    expect(fake.state.calls.some((call) => call.path.includes("/rpc/"))).toBe(false);
    await login("bilinmeyen");
    await expect(read(mine)).rejects.toThrow(NotFoundError);
  });

  it.each(["staff", "admin"])("%s her talebi açabilir", async (role) => {
    await login(role);
    await expect(read(fake.addRequest(other, 1).id)).resolves.toBeTruthy();
  });

  it("okuma hatası 'bulunamadı' veya boş liste gibi gösterilmez", async () => {
    const { id } = fake.addRequest(me, 1);
    await login();
    fake.state.failNext = { path, status: 403, code: "42501" };
    await expect(read(id)).rejects.toThrow("Talep okunamadı (42501)");
  });
});

describe("detay içeriği", () => {
  it("sahip ve atanan kişi numarası sayfaya taşınmaz", async () => {
    const { id } = fake.addRequest(me, 1);
    await login();
    const { request } = await getRequestDetail(id);
    expect(request).toMatchObject({ id, title: "Talep 1", status: "new" });
    expect(JSON.stringify(request)).not.toContain(me);
  });

  it("yorumlar 20'şer, geçmiş 10'ar gelir; yeniden eskiye", async () => {
    const { id } = fake.addRequest(me, 1);
    addComments(id, 40);
    for (let n = 1; n <= 11; n++) {
      const created_at = new Date(Date.UTC(2026, 9, 1, 0, n)).toISOString();
      fake.history.push({ request_id: id, actor_id: other, action: "request.status_changed", from: "new", to: `d${n}`, created_at });
    }
    await login();
    const first = await getRequestComments(id, 1);
    expect([first.rows.length, first.rows[0].body, first.hasNext]).toEqual([20, "Yorum 40", true]);
    const second = await getRequestComments(id, 2);
    expect([second.rows.length, second.rows.at(-1)!.body, second.hasNext]).toEqual([20, "Yorum 1", false]);
    expect(await getRequestComments(id, 3)).toEqual({ rows: [], hasNext: false });
    expect(await getRequestHistory(id, 1)).toMatchObject({ hasNext: true, rows: { length: 10, 0: { new_value: "d11" } } });
    expect((await getRequestHistory(id, 2)).rows).toHaveLength(1);
  });

  it.each(["get_request_comments", "get_request_history"])("%s hatası boş liste sayılmaz", async (name) => {
    const { id } = fake.addRequest(me, 1);
    await login();
    fake.state.failNext = { path: `/rest/v1/rpc/${name}`, status: 500, code: "XX000" };
    const read = name.endsWith("comments") ? getRequestComments : getRequestHistory;
    await expect(read(id, 1)).rejects.toThrow("okunamadı (XX000)");
  });
});

describe("durum değiştirme", () => {
  const change = (input: object = {}) =>
    changeRequestStatus({ requestId: fake.requests[0].id, from: "new", to: "progress", ...input });
  beforeEach(() => {
    fake.addRequest(me, 1);
  });

  it("oturumsuz ve öğrenci (kendi talebinde bile) değiştiremez", async () => {
    await expect(change()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    await login();
    await expect(change()).rejects.toThrow(NotFoundError);
    expect(fake.requests[0].status).toBe("new");
    expect(fake.state.calls.some((call) => call.path === path)).toBe(false);
  });

  it.each(["staff", "admin"])("%s izinli geçişi yapar, geçmişe kendi adıyla düşer", async (role) => {
    await login(role);
    expect(await change()).toBe("changed");
    expect(fake.requests[0].status).toBe("progress");
    expect(fake.history).toMatchObject([{ actor_id: me, from: "new", to: "progress" }]);
  });

  it.each([
    ["izinsiz geçiş", { to: "resolved" }, "notAllowed"],
    ["aynı durum", { to: "new" }, "notAllowed"],
    ["tanınmayan durum", { to: "deleted" }, "invalid"],
    ["bozuk talep kimliği", { requestId: "1" }, "invalid"],
    ["uydurma işlem yapan", { actor_id: randomUUID() }, "invalid"],
  ])("%s veritabanına gitmez", async (_name, input, expected) => {
    await login("staff");
    expect(await change(input)).toBe(expected);
    expect(fake.state.calls.some((call) => call.path === path)).toBe(false);
  });

  it("durum bu arada değiştiyse üzerine yazmaz", async () => {
    await login("staff");
    fake.requests[0].status = "resolved";
    expect(await change()).toBe("changedMeanwhile");
    expect(fake.requests[0].status).toBe("resolved");
  });

  it.each([
    ["23514", "notAllowed"],
    ["XX000", "failed"],
  ])("veritabanı hatası %s", async (code, expected) => {
    await login("staff");
    fake.state.failNext = { path, status: 400, code };
    expect(await change()).toBe(expected);
    expect(log).toHaveBeenCalledWith(`[requests] changeRequestStatus: ${code}`);
  });
});
