import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { requestPasswordReset, resetPassword, signIn } from "@/features/auth/actions";
import { authMessages } from "@/features/auth/messages";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const email = "ogrenci@example.test";
const oldPassword = "eski-uzun-parola";
const newPassword = "yeni-uzun-parola";
let fake: FakeSupabase;

beforeAll(async () => {
  fake = await startFakeSupabase();
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fake.endAllSessions();
  fake.addUser(email, oldPassword);
  fake.state.failNext = null;
  fake.state.mails.length = 0;
  jar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const request = (address = email) => requestPasswordReset({}, form({ email: address }));
const save = (code: string, password = newPassword) => resetPassword({}, form({ code, password }));
const login = (password: string) => signIn({}, form({ email, password }));
// E-postadaki bağlantıya tıklar; Supabase'in uygulamaya döndüğü adresi verir.
async function openMail(index = 0) {
  const response = await fetch(fake.state.mails[index].link, { redirect: "manual" });
  return new URL(response.headers.get("location")!);
}
const codeFromMail = async (index = 0) => (await openMail(index)).searchParams.get("code")!;
const sessionCookies = () => [...jar.keys()].filter((name) => name.includes("auth-token"));

describe("parola sıfırlama isteği", () => {
  it("kayıtlı, kayıtsız ve e-posta sınırına takılan adres aynı yanıtı ve aynı çerez biçimini alır", async () => {
    const results = [];
    for (const [address, failure] of [
      [email, null],
      ["yok@example.test", null],
      [email, { path: "/recover", status: 429, code: "over_email_send_rate_limit" }],
      [email, { path: "/recover", status: 500, code: "unexpected_failure" }],
    ] as const) {
      jar.clear();
      fake.state.failNext = failure;
      const state = await request(address);
      results.push({
        state,
        cookies: [...jar.values()].map(({ name, value, options }) => ({ name, length: value.length, options })),
      });
    }
    expect(results[0].state).toEqual({ done: authMessages.resetRequested });
    expect(results[0].cookies).toMatchObject([{ options: { httpOnly: true, maxAge: 7200 } }]);
    for (const result of results) expect(result).toEqual(results[0]);
  });

  it("dönüş adresini SITE_URL'den üretir", async () => {
    await request();
    const target = await openMail();
    expect(target.origin + target.pathname).toBe("http://localhost:3000/parola-yenile");
  });
});

describe("yeni parola", () => {
  it("parolayı değiştirir, bütün oturumları kapatır, tarayıcıda oturum bırakmaz", async () => {
    await expect(login(oldPassword)).rejects.toMatchObject({ to: "/panel" });
    await request();
    await expect(save(await codeFromMail())).rejects.toMatchObject({ to: "/giris?durum=parola-yenilendi" });
    expect(jar.size).toBe(0);
    expect(fake.sessions.size).toBe(0);
    expect((await login(oldPassword)).message).toBe(authMessages.signInFailed);
    await expect(login(newPassword)).rejects.toMatchObject({ to: "/panel" });
  });

  it("ikinci istek ilk e-postadaki bağlantıyı bozmaz", async () => {
    await request();
    fake.state.failNext = { path: "/recover", status: 429, code: "over_email_send_rate_limit" };
    await request();
    await expect(save(await codeFromMail())).rejects.toMatchObject({ to: "/giris?durum=parola-yenilendi" });
  });

  it("kısa parola kodu harcamaz", async () => {
    await request();
    const code = await codeFromMail();
    expect((await save(code, "kisa")).fieldErrors).toHaveProperty("password");
    await expect(save(code)).rejects.toMatchObject({ to: "/giris?durum=parola-yenilendi" });
  });

  it("kod ikinci kez ve başka tarayıcıda kullanılamaz", async () => {
    await request();
    const code = await codeFromMail();
    const cookies = new Map(jar);
    jar.clear();
    expect((await save(code)).message).toBe(authMessages.resetLinkInvalid);
    // Başka bir isteğin çerezi de işe yaramaz.
    await request("baska@example.test");
    expect((await save(code)).message).toBe(authMessages.resetLinkInvalid);
    jar.clear();
    cookies.forEach((value, name) => jar.set(name, value));
    await expect(save(code)).rejects.toMatchObject({ to: "/giris?durum=parola-yenilendi" });
    cookies.forEach((value, name) => jar.set(name, value));
    expect((await save(code)).message).toBe(authMessages.resetLinkInvalid);
  });

  it("eski parolanın aynısı yazılırsa da tamamlanır", async () => {
    await request();
    await expect(save(await codeFromMail(), oldPassword)).rejects.toMatchObject({ to: "/giris?durum=parola-yenilendi" });
  });

  it("Supabase parolayı reddederse söyler ve oturum bırakmaz", async () => {
    await request();
    const code = await codeFromMail();
    fake.state.failNext = { path: "/user", status: 422, code: "weak_password" };
    expect((await save(code)).message).toBe(authMessages.weakPassword);
    expect(sessionCookies()).toEqual([]);
    expect(fake.sessions.size).toBe(0);
  });

  it.each(["", "x".repeat(201), "uydurma-kod"])("geçersiz kodu reddeder", async (code) => {
    await request();
    expect((await save(code)).message).toBe(authMessages.resetLinkInvalid);
  });
});
