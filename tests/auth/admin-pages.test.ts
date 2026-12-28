import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import AuditPage from "@/app/panel/yonetim/denetim/page";
import UsersPage from "@/app/panel/yonetim/kullanicilar/page";
import UserPage from "@/app/panel/yonetim/kullanicilar/[id]/page";
import { changeRole } from "@/features/admin/actions";
import { getAuditPage } from "@/features/admin/audit-log";
import { roleMessages } from "@/features/admin/messages";
import { getManagedUser, getUserPage } from "@/features/admin/users";
import { signIn } from "@/features/auth/actions";
import { fakeSecretKey, startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const email = "kisi@example.test";
const password = "uzun-bir-parola";
let fake: FakeSupabase;
let me: string;
let target: string;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
  target = fake.addUser("hedef@example.test", password).id;
  fake.names.set(me, "Ada Yönetici").set(target, "Ekin Aday");
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", fakeSecretKey);
  vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.history.length = 0;
  fake.roles.clear();
  fake.roles.set(target, "student");
  jar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function login(role = "admin") {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
  fake.state.calls.length = 0;
}
const searchParams = Promise.resolve({});
const roleForm = (extra = {}) => form({ userId: target, from: "student", to: "staff", password, ...extra });

describe("yönetim erişimi", () => {
  it.each<[string, () => Promise<unknown>]>([
    ["kullanıcı listesi sayfası", () => UsersPage({ searchParams })],
    ["denetim kaydı sayfası", () => AuditPage({ searchParams })],
    ["denetim kaydı", () => getAuditPage({ page: 1 })],
    ["kullanıcı sayfası", () => UserPage({ params: Promise.resolve({ id: target }) })],
    ["kullanıcı listesi", () => getUserPage({ page: 1 })],
    ["tek kullanıcı", () => getManagedUser(target)],
    ["rol değiştirme", () => changeRole({}, roleForm())],
  ])("%s: oturumsuz, öğrenci ve personele kapalı, yöneticiye açık", async (_name, run) => {
    await expect(run()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    for (const role of ["student", "staff", "bilinmeyen"]) {
      await login(role);
      await expect(run()).rejects.toThrow(NotFoundError);
      expect(fake.state.calls.some(({ path }) => path.includes("/rpc/"))).toBe(false);
    }
    expect(fake.roles.get(target)).toBe("student");
    await login();
    expect(await run()).toBeTruthy();
  });
});

describe("kullanıcılar", () => {
  it("süzgeç ve sayfa veritabanına iletilir; bir kayıt fazla istenir", async () => {
    await login();
    expect((await getUserPage({ page: 1 })).users).toHaveLength(2);
    expect(await getUserPage({ role: "student", page: 1 })).toMatchObject({ hasNext: false, users: [{ id: target, full_name: "Ekin Aday" }] });
    fake.state.calls.length = 0;
    await getUserPage({ page: 3 });
    expect(fake.state.calls.at(-1)?.body).toEqual({ only_id: null, only_role: null, skip_rows: 40, take_rows: 21 });
  });

  it("olmayan ve bozuk kimlik aynı 'bulunamadı' yanıtını alır", async () => {
    await login();
    for (const id of [randomUUID(), "1", "1' or '1'='1"]) await expect(getManagedUser(id)).rejects.toThrow(NotFoundError);
  });

  it("okuma hatası boş liste gibi gösterilmez", async () => {
    await login();
    fake.state.failNext = { path: "/rest/v1/rpc/get_users", status: 500, code: "XX000" };
    await expect(getUserPage({ page: 1 })).rejects.toThrow("Kullanıcılar okunamadı (XX000)");
  });

  it("rol formu sonucu söyler, parolayı geri göndermez, sahte alanı reddeder", async () => {
    await login();
    expect(await changeRole({}, roleForm({ password: "yanlis-parola" }))).toEqual({ message: roleMessages.wrongPassword });
    expect(await changeRole({}, roleForm({ actor_id: target }))).toEqual({ message: roleMessages.invalid });
    expect(await changeRole({}, roleForm({ userId: me, from: "admin" }))).toEqual({ message: roleMessages.ownRole });
    expect(await changeRole({}, roleForm())).toEqual({ message: roleMessages.changed, done: true });
    expect(await changeRole({}, roleForm({ to: "admin" }))).toEqual({ message: roleMessages.changedMeanwhile });
    expect(fake.roles.get(target)).toBe("staff");
  });
});

describe("denetim kaydı", () => {
  it("rol değişikliği kayda işlemi yapanla düşer; süzgeç ve sayfa veritabanına iletilir", async () => {
    await login();
    await changeRole({}, roleForm());
    const { entries, hasNext } = await getAuditPage({ page: 1, action: "profile.role_changed", actor: me });
    expect(hasNext).toBe(false);
    expect(entries).toMatchObject([
      { record_id: target, target_name: "Ekin Aday", old_value: "student", new_value: "staff", actor_id: me, actor_name: "Ada Yönetici" },
    ]);
    fake.state.calls.length = 0;
    expect((await getAuditPage({ page: 2, from: "2026-12-01", to: "2026-12-02" })).entries).toEqual([]);
    expect(fake.state.calls.at(-1)?.body).toEqual({
      only_action: null, only_actor: null, from_day: "2026-12-01", to_day: "2026-12-02", skip_rows: 20, take_rows: 21,
    });
  });

  it("20'şer gelir; okuma hatası boş liste gibi gösterilmez", async () => {
    for (let n = 0; n < 21; n++) {
      fake.history.push({ request_id: target, actor_id: null, action: "profile.role_changed", from: "student", to: "staff", created_at: "2026-12-01T09:00:00Z" });
    }
    await login();
    expect(await getAuditPage({ page: 1 })).toMatchObject({ hasNext: true, entries: { length: 20 } });
    fake.state.failNext = { path: "/rest/v1/rpc/get_audit_log", status: 500, code: "XX000" };
    await expect(getAuditPage({ page: 1 })).rejects.toThrow("Denetim kaydı okunamadı (XX000)");
  });
});
