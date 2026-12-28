import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { requireRole } from "@/lib/auth";
import { userRoles, type UserRole } from "@/lib/db-enums";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const email = "kisi@example.test";
const password = "uzun-bir-parola";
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
  fake.state.failNext = null;
  fake.state.calls.length = 0;
  fake.roles.clear();
  jar.clear();
});
afterEach(() => vi.unstubAllEnvs());

async function loginAs(role?: string) {
  if (role) fake.roles.set(userId, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
}

describe("requireRole", () => {
  it("oturum yoksa girişe yönlendirir, Supabase'e gitmez", async () => {
    await expect(requireRole("student", "staff", "admin")).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    expect(fake.state.calls).toEqual([]);
  });

  it.each(userRoles)("%s yalnızca kendi rolüne açık yere girer", async (role) => {
    await loginAs(role);
    expect(await requireRole(role)).toEqual({ id: userId, email, role });
    const [first, ...rest] = userRoles.filter((other) => other !== role) as [UserRole, ...UserRole[]];
    await expect(requireRole(first, ...rest)).rejects.toThrow(NotFoundError);
  });

  it("birden çok izinli rolü kabul eder", async () => {
    await loginAs("admin");
    expect(await requireRole("staff", "admin")).toMatchObject({ role: "admin" });
  });

  it.each([undefined, "owner"])("profil yoksa veya rol tanınmıyorsa reddeder (%s)", async (role) => {
    await loginAs(role);
    await expect(requireRole("student", "staff", "admin")).rejects.toThrow(NotFoundError);
  });

  it("alınan rol, oturum sürerken hemen geçersiz olur", async () => {
    await loginAs("staff");
    expect(await requireRole("staff")).toMatchObject({ role: "staff" });
    fake.roles.set(userId, "student");
    await expect(requireRole("staff")).rejects.toThrow(NotFoundError);
  });

  it("rol okunamazsa yetki vermez, hata sayfası açılır", async () => {
    await loginAs("admin");
    fake.state.failNext = { path: "/rest/v1/profiles", status: 403, code: "42501" };
    await expect(requireRole("admin")).rejects.toThrow("Kullanıcı rolü okunamadı (42501)");
  });
});
