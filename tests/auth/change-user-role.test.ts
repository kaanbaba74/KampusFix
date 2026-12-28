import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { changeUserRole } from "@/features/admin/change-user-role";
import { signIn } from "@/features/auth/actions";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const email = "kisi@example.test";
const password = "uzun-bir-parola";
const target = "00000000-0000-4000-8000-000000000001";
const rpc = "/rest/v1/rpc/change_user_role";
let fake: FakeSupabase;
let userId: string;

beforeAll(async () => {
  fake = await startFakeSupabase();
  userId = fake.addUser(email, password).id;
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sunucu-test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.state.rpcCalls.length = 0;
  fake.roles.clear();
  jar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function loginAs(role: string) {
  fake.roles.set(userId, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
}

describe("changeUserRole", () => {
  it("oturum yoksa girişe yönlendirir", async () => {
    await expect(changeUserRole({ userId: target, role: "admin" })).rejects.toMatchObject({
      to: "/giris?durum=giris-gerekli",
    });
    expect(fake.state.rpcCalls).toEqual([]);
  });

  it.each(["student", "staff"])("%s çağırırsa sunucu anahtarı hiç kullanılmaz", async (role) => {
    await loginAs(role);
    await expect(changeUserRole({ userId: target, role: "admin" })).rejects.toThrow(NotFoundError);
    expect(fake.state.rpcCalls).toEqual([]);
  });

  it("işlemi yapan oturumdan alınır; istekteki actor_id yok sayılır", async () => {
    await loginAs("admin");
    expect(await changeUserRole({ userId: target, role: "staff", actor_id: target })).toBe("changed");
    expect(fake.state.rpcCalls).toEqual([
      { path: rpc, body: { actor_id: userId, target_id: target, new_role: "staff" }, apikey: "sunucu-test" },
    ]);
  });

  it.each([null, {}, { userId: "1", role: "staff" }, { userId: target, role: "owner" }])(
    "geçersiz isteği veritabanına göndermez (%#)",
    async (input) => {
      await loginAs("admin");
      expect(await changeUserRole(input)).toBe("invalid");
      expect(fake.state.rpcCalls).toEqual([]);
    },
  );

  it.each([
    [403, "42501", "notAllowed"],
    [400, "23514", "ownRole"],
    [400, "P0002", "notFound"],
    [400, "XX000", "failed"],
  ])("veritabanı hatasını ayrıntı vermeden bildirir (%s %s)", async (status, code, expected) => {
    await loginAs("admin");
    fake.state.failNext = { path: rpc, status, code };
    expect(await changeUserRole({ userId: target, role: "staff" })).toBe(expected);
  });
});
