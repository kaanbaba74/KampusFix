import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { updateProfile } from "@/features/profile/actions";
import { getOwnProfile } from "@/features/profile/own-profile";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
const profilePath = "/rest/v1/profiles";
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
  fake.roles.clear();
  fake.names.clear();
  fake.roles.set(other, "student");
  fake.names.set(other, "Başka Kişi");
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
const writes = () => fake.state.calls.filter(({ path, body }) => path === profilePath && Object.keys(body).length > 0);

describe("profil", () => {
  it("oturum yoksa okunmaz ve yazılmaz", async () => {
    fake.state.calls.length = 0;
    await expect(getOwnProfile()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    await expect(updateProfile({}, form({ fullName: "Ayşe" }))).rejects.toMatchObject({
      to: "/giris?durum=giris-gerekli",
    });
    expect(fake.state.calls).toEqual([]);
  });

  it.each(["student", "staff", "admin"])("%s kendi profilini görür ve adını değiştirir", async (role) => {
    await login(role);
    expect(await getOwnProfile()).toMatchObject({ email, role, fullName: null });
    expect(await updateProfile({}, form({ fullName: "  Ayşe   Yılmaz " }))).toEqual({
      fullName: "Ayşe Yılmaz",
      saved: true,
    });
    expect((await getOwnProfile()).fullName).toBe("Ayşe Yılmaz");
  });

  it("izinsiz alanlar ve başkasının kimliği veritabanına iletilmez", async () => {
    await login();
    const forged = { fullName: "Ayşe", id: other, user_id: other, role: "admin", created_at: "2000-01-01", email: "x@y.z" };
    expect(await updateProfile({ fullName: "x", saved: true }, form(forged))).toMatchObject({ saved: true });
    expect(writes().map(({ body }) => body)).toEqual([{ full_name: "Ayşe" }]);
    expect(fake.roles.get(me)).toBe("student");
    expect(fake.names.get(other)).toBe("Başka Kişi");
  });

  it("boş ad kaydı siler", async () => {
    await login();
    fake.names.set(me, "Ayşe");
    expect(await updateProfile({}, form({ fullName: "   " }))).toEqual({ fullName: "", saved: true });
    expect(fake.names.get(me)).toBeNull();
  });

  it.each([
    ["tek harf", "A"],
    ["101 karakter", "x".repeat(101)],
    ["satır sonu", "Ayşe\nYılmaz"],
    ["yazı yönü karakteri", "Ayşe\u202eYılmaz"],
    ["sıfır karakteri", "Ayşe\0Yılmaz"],
  ])("geçersiz adı yazmadan reddeder: %s", async (_name, fullName) => {
    await login();
    const state = await updateProfile({}, form({ fullName }));
    expect(state.errors).toHaveLength(1);
    expect(state.fullName).toBe(fullName);
    expect(writes()).toEqual([]);
  });

  it("alan hiç gönderilmezse veya dosya gelirse adı silmez", async () => {
    await login();
    const file = new FormData();
    file.set("fullName", new File(["x"], "x.txt"));
    for (const data of [form({}), file]) expect((await updateProfile({}, data)).errors).toHaveLength(1);
    expect(writes()).toEqual([]);
  });

  it("veritabanı hatasında genel mesaj verir, loga adı yazmaz", async () => {
    await login();
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fake.state.failNext = null;
    const original = fake.state.calls.push.bind(fake.state.calls);
    // Rol okuması geçsin, yalnızca yazma isteği hata alsın.
    fake.state.calls.push = (...calls) => {
      if (Object.keys(calls[0].body).length > 0) fake.state.failNext = { path: profilePath, status: 500, code: "XX000" };
      return original(...calls);
    };
    const state = await updateProfile({}, form({ fullName: "Ayşe Yılmaz" }));
    fake.state.calls.push = original;
    expect(state).toEqual({ fullName: "Ayşe Yılmaz", message: "Profilin kaydedilemedi. Biraz sonra tekrar dene." });
    expect(log).toHaveBeenLastCalledWith(expect.stringContaining('"event":"profile.updateProfile","code":"XX000"'));
  });
});
