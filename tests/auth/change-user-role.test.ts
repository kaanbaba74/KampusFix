import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { changeUserRole } from "@/features/admin/change-user-role";
import { signIn } from "@/features/auth/actions";
import { fakeSecretKey, startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const email = "kisi@example.test";
const password = "uzun-bir-parola";
const rpc = "/rest/v1/rpc/change_user_role";
let fake: FakeSupabase;
let me: string;
let target: string;
let log: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
  target = fake.addUser("hedef@example.test", password).id;
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", fakeSecretKey);
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.state.rpcCalls.length = 0;
  fake.history.length = 0;
  fake.roles.clear();
  fake.roles.set(target, "student");
  fake.users.get("hedef@example.test")!.confirmed = true;
  fake.endAllSessions();
  jar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function loginAs(role: string) {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
  fake.state.calls.length = 0;
}
const run = (extra: object = {}) => changeUserRole({ userId: target, from: "student", to: "staff", password, ...extra });
const passwordChecks = () => fake.state.calls.filter(({ path }) => path === "/token").length;

describe("changeUserRole", () => {
  it("oturum yoksa girişe yönlendirir", async () => {
    await expect(run()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    expect(fake.state.rpcCalls).toEqual([]);
  });

  it.each(["student", "staff"])("%s çağırırsa ne parola sorulur ne sunucu anahtarı kullanılır", async (role) => {
    await loginAs(role);
    await expect(run()).rejects.toThrow(NotFoundError);
    await expect(run({ userId: me, from: role, to: "admin" })).rejects.toThrow(NotFoundError);
    expect([fake.state.rpcCalls, passwordChecks()]).toEqual([[], 0]);
  });

  it("işlemi yapan oturumdan alınır; geçici oturum kapanır, yöneticinin oturumu kalır", async () => {
    await loginAs("admin");
    expect(await run()).toBe("changed");
    expect(fake.state.rpcCalls).toEqual([
      { path: rpc, body: { actor_id: me, target_id: target, expected_role: "student", new_role: "staff" }, apikey: fakeSecretKey },
    ]);
    expect(fake.roles.get(target)).toBe("staff");
    expect(fake.history).toMatchObject([{ actor_id: me, request_id: target, from: "student", to: "staff" }]);
    expect(fake.sessions.size).toBe(1);
    expect(await run({ from: "staff", to: "student" })).toBe("changed");
  });

  it.each<[string, object, string]>([
    ["boş istek", { userId: undefined }, "invalid"],
    ["bozuk kimlik", { userId: "1" }, "invalid"],
    ["tanınmayan rol", { to: "owner" }, "invalid"],
    ["görülen rol yok", { from: undefined }, "invalid"],
    ["parola yok", { password: "" }, "invalid"],
    ["sahte işlem yapan", { actor_id: "00000000-0000-4000-8000-000000000001" }, "invalid"],
    ["sahte e-posta", { email: "hedef@example.test" }, "invalid"],
    ["aynı rol", { to: "student" }, "unchanged"],
  ])("%s: parola sorulmaz, veritabanına gitmez", async (_name, extra, expected) => {
    await loginAs("admin");
    expect(await run(extra)).toBe(expected);
    expect([fake.state.rpcCalls, passwordChecks()]).toEqual([[], 0]);
  });

  it("yönetici kendi rolünü değiştiremez", async () => {
    await loginAs("admin");
    expect(await run({ userId: me, from: "admin", to: "student" })).toBe("ownRole");
    expect(fake.state.rpcCalls).toEqual([]);
  });

  it("yanlış parolayla rol değişmez; art arda denemede doğru parola da beklemeye alınır", async () => {
    await loginAs("admin");
    for (let n = 0; n < 10; n++) expect(await run({ password: "yanlis-parola" })).toBe("wrongPassword");
    expect(await run()).toBe("tooManyRequests");
    expect(fake.state.rpcCalls).toEqual([]);
    expect(fake.roles.get(target)).toBe("student");
    expect(JSON.stringify(log.mock.calls)).not.toContain("parola");
  });

  it("parola doğrulanamazsa (servis hatası) rol değişmez", async () => {
    await loginAs("admin");
    fake.state.failNext = { path: "/token", status: 500, code: "unexpected_failure" };
    expect(await run()).toBe("failed");
    expect(fake.state.rpcCalls).toEqual([]);
  });

  it("rol bu arada değiştiyse üzerine yazılmaz", async () => {
    await loginAs("admin");
    fake.roles.set(target, "admin");
    expect(await run()).toBe("changedMeanwhile");
    expect(fake.roles.get(target)).toBe("admin");
  });

  it("aynı anda gelen iki değişiklikten yalnızca biri yazılır", async () => {
    await loginAs("admin");
    const results = await Promise.all([run(), run({ to: "admin" })]);
    expect([...results].sort()).toEqual(["changed", "changedMeanwhile"]);
    expect(fake.history).toHaveLength(1);
  });

  it("e-postası onaylanmamış hesaba yetki verilmez", async () => {
    await loginAs("admin");
    fake.users.get("hedef@example.test")!.confirmed = false;
    expect(await run()).toBe("emailNotConfirmed");
  });

  it.each([
    [403, "42501", "notAllowed"],
    [400, "23514", "ownRole"],
    [400, "P0002", "notFound"],
    [400, "XX000", "failed"],
  ])("veritabanı hatasını ayrıntı vermeden bildirir (%s %s)", async (status, code, expected) => {
    await loginAs("admin");
    fake.state.failNext = { path: rpc, status, code };
    expect(await run()).toBe(expected);
    expect(log).toHaveBeenCalledWith(expect.stringContaining(`"event":"admin.changeUserRole","code":"${code}"`));
  });
});
