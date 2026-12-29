import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn, signOut } from "@/features/auth/actions";
import { authMessages } from "@/features/auth/messages";
import { requireUser } from "@/lib/auth";
import { proxy } from "@/proxy";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
let fake: FakeSupabase;
let userId: string;

beforeAll(async () => {
  fake = await startFakeSupabase();
  userId = fake.addUser(email, password).id;
  fake.addUser("onaysiz@example.test", password, false);
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.tokenLifetime = 3600;
  fake.state.failNext = null;
  fake.state.calls.length = 0;
  jar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const submit = (fields: Record<string, string>) => signIn({}, form(fields));
const login = () => expect(submit({ email, password })).rejects.toMatchObject({ to: "/panel" });
const toLogin = { to: "/giris?durum=giris-gerekli" };
const visitPanel = (method = "GET") =>
  proxy(
    new NextRequest("http://localhost:3000/panel?x=1", {
      method,
      headers: { cookie: [...jar.values()].map(({ name, value }) => `${name}=${value}`).join("; ") },
    }),
  );

describe("giriş", () => {
  it("doğru bilgilerle httpOnly çerez yazar ve panele yönlendirir", async () => {
    await login();
    expect(jar.size).toBeGreaterThan(0);
    for (const { options } of jar.values()) expect(options).toMatchObject({ httpOnly: true, maxAge: 604800 });
    expect(await requireUser()).toEqual({ id: userId, email });
  });

  it("bekleyen talebi olan öğrenciyi yeni talebe, diğer rolleri panele götürür; formdaki adres kullanılmaz", async () => {
    const enter = (devam: string) => submit({ email, password, devam });
    fake.roles.set(userId, "student");
    await expect(enter("talep")).rejects.toMatchObject({ to: "/panel/talepler/yeni" });
    await expect(enter("https://evil.example")).rejects.toMatchObject({ to: "/panel" });
    fake.roles.set(userId, "staff");
    await expect(enter("talep")).rejects.toMatchObject({ to: "/panel" });
    fake.roles.delete(userId);
    await expect(enter("talep")).rejects.toMatchObject({ to: "/panel" });
  });

  it("hesap yok, parola yanlış ve e-posta onaysız durumları aynı yanıtı alır", async () => {
    const messages = [
      await submit({ email: "yok@example.test", password }),
      await submit({ email, password: "yanlis-parola" }),
      await submit({ email: "onaysiz@example.test", password }),
    ].map((state) => state.message);
    expect(new Set(messages)).toEqual(new Set([authMessages.signInFailed]));
    expect(jar.size).toBe(0);
  });

  it("deneme sınırını ve servis hatasını ayrı söyler", async () => {
    fake.state.failNext = { path: "/token", status: 429, code: "over_request_rate_limit" };
    expect((await submit({ email, password })).message).toBe(authMessages.tooManyRequests);
    fake.state.failNext = { path: "/token", status: 500, code: "unexpected_failure" };
    expect((await submit({ email, password })).message).toBe(authMessages.unavailable);
  });

  it("boş parolayı Supabase'e göndermez", async () => {
    expect((await submit({ email, password: "" })).fieldErrors).toHaveProperty("password");
    expect(fake.state.calls).toEqual([]);
  });
});

describe("çıkış", () => {
  it("çerezi siler ve oturumu Supabase'de de kapatır", async () => {
    await login();
    const before = fake.sessions.size;
    await expect(signOut()).rejects.toMatchObject({ to: "/giris?durum=cikis" });
    expect(jar.size).toBe(0);
    expect(fake.sessions.size).toBe(before - 1);
  });

  it("Supabase hata verse de çerezi siler", async () => {
    await login();
    fake.state.failNext = { path: "/logout", status: 500, code: "unexpected_failure" };
    await expect(signOut()).rejects.toMatchObject({ to: "/giris?durum=cikis" });
    expect(jar.size).toBe(0);
  });

  it("oturum yokken de girişe yönlendirir", async () => {
    await expect(signOut()).rejects.toMatchObject({ to: "/giris?durum=cikis" });
  });
});

describe("requireUser ve korumalı sayfa", () => {
  it("oturum yoksa girişe yönlendirir, Supabase'e gitmez", async () => {
    await expect(requireUser()).rejects.toMatchObject(toLogin);
    const response = await visitPanel();
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost:3000/giris?durum=giris-gerekli");
    expect(fake.state.calls).toEqual([]);
  });

  it("iptal edilmiş oturumu, token süresi dolmamış olsa da reddeder", async () => {
    await login();
    fake.endAllSessions();
    await expect(requireUser()).rejects.toMatchObject(toLogin);
  });

  it("süresi dolan ve yenilenemeyen oturumda proxy girişe yönlendirip çerezi siler", async () => {
    fake.state.tokenLifetime = -60;
    await login();
    fake.endAllSessions();
    const response = await visitPanel();
    expect(response.status).toBe(307);
    const written = response.cookies.getAll();
    expect(written.length).toBeGreaterThan(0);
    expect(written.every(({ value }) => value === "")).toBe(true);
  });

  it("içeriği değiştirilmiş token ile kimlik alınamaz", async () => {
    await login();
    const [[name, cookie]] = jar;
    const session = JSON.parse(Buffer.from(cookie.value.replace("base64-", ""), "base64url").toString());
    const [head, , signature] = session.access_token.split(".");
    const forged = { sub: "baska", session_id: "yok", role: "authenticated", exp: 4102444800 };
    session.access_token = `${head}.${Buffer.from(JSON.stringify(forged)).toString("base64url")}.${signature}`;
    jar.set(name, { ...cookie, value: `base64-${Buffer.from(JSON.stringify(session)).toString("base64url")}` });
    await expect(requireUser()).rejects.toMatchObject(toLogin);
    expect((await visitPanel()).status).toBe(307);
  });

  it("geçerli oturum panele girer; Supabase'e ulaşılamazsa çıkış yapılmış sayılmaz", async () => {
    await login();
    expect((await visitPanel()).status).toBe(200);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:1");
    await expect(requireUser()).rejects.toThrow("ulaşılamadı");
    expect(jar.size).toBeGreaterThan(0);
  });

  it("süresi dolmuş oturumla gönderilen form yönlendirilmez; kararı action verir", async () => {
    expect((await visitPanel("POST")).status).toBe(200);
  });
});
