import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { changeRequestAssignee, changeRequestPriority, changeRequestStatus } from "@/features/requests/change-request";
import { getRequestAssignee, getTeamMembers, getTeamRequestPage } from "@/features/requests/team-requests";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const email = "personel@example.test";
const password = "uzun-bir-parola";
const path = "/rest/v1/requests";
let fake: FakeSupabase;
let me: string;
let colleague: string;
let student: string;
let log: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
  colleague = fake.addUser("diger@example.test", password).id;
  student = fake.addUser("ogrenci@example.test", password).id;
  fake.names.set(me, "Derya Usta").set(colleague, "Ekin Usta").set(student, "Öğrenci Adı");
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.requests.length = 0;
  fake.history.length = 0;
  fake.roles.clear();
  fake.roles.set(colleague, "staff").set(student, "student");
  jar.clear();
  vi.mocked(revalidatePath).mockClear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function login(role = "staff") {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
  fake.state.calls.length = 0;
}
const request = () => fake.requests[0];
const change = {
  status: (extra: object = {}) => changeRequestStatus({ requestId: request().id, from: "new", to: "progress", ...extra }),
  priority: (extra: object = {}) => changeRequestPriority({ requestId: request().id, from: "normal", to: "high", ...extra }),
  assignee: (extra: object = {}) =>
    changeRequestAssignee({ requestId: request().id, from: null, to: colleague, version: request().updated_at, ...extra }),
};
type Kind = keyof typeof change;
const kinds = Object.keys(change) as Kind[];
const touched = () => fake.state.calls.some((call) => call.path === path || call.path.includes("/rpc/"));

describe("yetki", () => {
  it.each<[string, () => Promise<unknown>]>([
    ["liste", () => getTeamRequestPage({ page: 1 })],
    ["çalışanlar", () => getTeamMembers()],
    ["atanan kişi", () => getRequestAssignee(request().id)],
    ...kinds.map((kind) => [`${kind} değiştirme`, () => change[kind]()] as [string, () => Promise<unknown>]),
  ])("%s: oturumsuz, öğrenci (kendi talebinde bile) ve bilinmeyen rol yapamaz", async (_name, run) => {
    fake.addRequest(me, 1);
    const before = { ...request() };
    await expect(run()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    for (const role of ["student", "bilinmeyen"]) {
      await login(role);
      await expect(run()).rejects.toThrow(NotFoundError);
      expect(touched()).toBe(false);
    }
    expect(request()).toEqual(before);
    expect(fake.history).toEqual([]);
  });
});

describe("personel listesi", () => {
  it.each(["staff", "admin"])("%s bütün talepleri atanan kişiyle görür, sahibinin kimliği gelmez", async (role) => {
    fake.addRequest(student, 1, { assigned_to: colleague });
    fake.addRequest(student, 2, { assigned_to: me });
    fake.addRequest(student, 3);
    await login(role);
    const { requests, hasNext } = await getTeamRequestPage({ page: 1 });
    expect(requests.map((row) => [row.title, row.assignee_kind, row.assignee_name])).toEqual([
      ["Talep 3", null, null],
      ["Talep 2", "self", "Derya Usta"],
      ["Talep 1", "team", "Ekin Usta"],
    ]);
    expect(hasNext).toBe(false);
    expect(JSON.stringify(requests)).not.toContain(student);
  });

  it("süzgeçler birlikte uygulanır; 'bana atananlar' kimliği oturumdan alır", async () => {
    fake.addRequest(student, 1, { assigned_to: me, status: "progress", priority: "high", category: "internet" });
    fake.addRequest(student, 2, { assigned_to: me });
    fake.addRequest(student, 3, { assigned_to: colleague });
    fake.addRequest(student, 4);
    await login();
    const titles = async (filter: object) => (await getTeamRequestPage({ page: 1, ...filter })).requests.map(({ title }) => title);
    expect(await titles({ assignee: "mine" })).toEqual(["Talep 2", "Talep 1"]);
    expect(await titles({ assignee: "none" })).toEqual(["Talep 4"]);
    expect(await titles({ assignee: colleague })).toEqual(["Talep 3"]);
    expect(await titles({ assignee: "mine", status: "progress", priority: "high", category: "internet" })).toEqual(["Talep 1"]);
  });

  it("20'şer gelir", async () => {
    for (let n = 1; n <= 21; n++) fake.addRequest(student, n);
    await login();
    expect(await getTeamRequestPage({ page: 1 })).toMatchObject({ hasNext: true, requests: { length: 20 } });
    expect(await getTeamRequestPage({ page: 2 })).toMatchObject({ hasNext: false, requests: { length: 1 } });
  });

  it("çalışan listesinde öğrenci yoktur; atanan kişi okunur", async () => {
    fake.addRequest(student, 1, { assigned_to: colleague });
    await login();
    expect((await getTeamMembers()).map(({ id }) => id).sort()).toEqual([me, colleague].sort());
    expect(await getRequestAssignee(request().id)).toEqual({ assignee_id: colleague, assignee_name: "Ekin Usta" });
  });

  it("okuma hatası boş liste gibi gösterilmez", async () => {
    await login();
    fake.state.failNext = { path: "/rest/v1/rpc/get_team_requests", status: 500, code: "XX000" };
    await expect(getTeamRequestPage({ page: 1 })).rejects.toThrow("Talepler okunamadı (XX000)");
  });
});

describe("değiştirme", () => {
  beforeEach(() => {
    fake.addRequest(student, 1);
  });

  it.each(["staff", "admin"])("%s üç alanı da değiştirir, geçmişe kendi adıyla düşer", async (role) => {
    await login(role);
    for (const kind of kinds) expect(await change[kind]()).toBe("changed");
    expect(request()).toMatchObject({ status: "progress", priority: "high", assigned_to: colleague });
    expect(fake.history).toMatchObject([
      { actor_id: me, action: "request.status_changed", from: "new", to: "progress" },
      { actor_id: me, action: "request.priority_changed", from: "normal", to: "high" },
      { actor_id: me, action: "request.assignee_changed", from: null, to: "Ekin Usta" },
    ]);
  });

  it("atama kaldırılabilir", async () => {
    request().assigned_to = colleague;
    await login();
    expect(await change.assignee({ from: colleague, to: null })).toBe("changed");
    expect(request().assigned_to).toBeNull();
  });

  it.each<[string, Kind, object, string]>([
    ["izinsiz geçiş", "status", { to: "resolved" }, "notAllowed"],
    ["aynı durum", "status", { to: "new" }, "notAllowed"],
    ["tanınmayan durum", "status", { to: "deleted" }, "invalid"],
    ["bozuk talep kimliği", "status", { requestId: "1" }, "invalid"],
    ["aynı öncelik", "priority", { to: "normal" }, "unchanged"],
    ["tanınmayan öncelik", "priority", { to: "urgent" }, "invalid"],
    ["aynı kişi", "assignee", { to: null }, "unchanged"],
    ["bozuk kişi kimliği", "assignee", { to: "1' or '1'='1" }, "invalid"],
    ["bozuk sürüm", "assignee", { version: "dün" }, "invalid"],
    ...kinds.map((kind) => ["uydurma işlem yapan", kind, { actor_id: randomUUID() }, "invalid"] as [string, Kind, object, string]),
    ...kinds.map((kind) => ["izinsiz alan", kind, { title: "Başka başlık" }, "invalid"] as [string, Kind, object, string]),
  ])("%s (%s) veritabanına gitmez", async (_name, kind, input, expected) => {
    await login();
    expect(await change[kind](input)).toBe(expected);
    expect(touched()).toBe(false);
  });

  it("öğrenciye atama reddedilir", async () => {
    await login("admin");
    expect(await change.assignee({ to: student })).toBe("notAllowed");
    expect(request().assigned_to).toBeNull();
    expect(log).toHaveBeenCalledWith(expect.stringContaining('"event":"requests.changeRequestAssignee","code":"23514"'));
  });

  it("değer bu arada değiştiyse üzerine yazmaz, ekranı yeniler", async () => {
    await login();
    const version = request().updated_at;
    Object.assign(request(), { status: "resolved", priority: "low", assigned_to: me, updated_at: new Date().toISOString() });
    const before = { ...request() };
    for (const kind of kinds) expect(await change[kind]({ ...(kind === "assignee" && { version }) })).toBe("changedMeanwhile");
    expect(request()).toEqual(before);
    expect(fake.history).toEqual([]);
    expect(revalidatePath).toHaveBeenCalledTimes(3);
  });

  it("aynı anda gelen iki atamadan yalnızca biri kaydedilir", async () => {
    await login();
    const version = request().updated_at;
    const results = await Promise.all([change.assignee({ version }), change.assignee({ version, to: me })]);
    expect([...results].sort()).toEqual(["changed", "changedMeanwhile"]);
    expect(fake.history).toHaveLength(1);
  });

  it.each(kinds)("%s: veritabanı hatası kullanıcıya sızmaz", async (kind) => {
    await login();
    fake.state.failNext = { path, status: 500, code: "XX000" };
    expect(await change[kind]()).toBe("failed");
    expect(log).toHaveBeenCalledWith(expect.stringMatching(/"event":"requests\.changeRequest\w+","code":"XX000"/));
  });
});
