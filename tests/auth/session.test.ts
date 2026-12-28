import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { proxy } from "@/proxy";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
let fake: FakeSupabase;

beforeAll(async () => {
  fake = await startFakeSupabase();
  fake.addUser(email, password);
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  fake.state.tokenLifetime = 3600;
  fake.state.calls.length = 0;
});
afterEach(() => vi.unstubAllEnvs());

// Giriş yapar ve tarayıcının göndereceği Cookie başlığını verir.
async function signIn() {
  const jar = new Map<string, string>();
  const supabase = createServerClient(fake.url, "sb_publishable_test", {
    cookies: { getAll: () => [], setAll: (items) => items.forEach(({ name, value }) => jar.set(name, value)) },
  });
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  expect(error).toBeNull();
  return [...jar].map(([name, value]) => `${name}=${value}`).join("; ");
}

const visit = (cookie = "", path = "/") =>
  proxy(new NextRequest(`http://localhost:3000${path}`, { headers: cookie ? { cookie } : {} }));
const sessionCookies = (response: Awaited<ReturnType<typeof visit>>) =>
  response.cookies.getAll().filter(({ name }) => name.includes("auth-token"));

describe("proxy: oturum yenileme", () => {
  it("oturum çerezi yoksa Supabase'e gitmez, env boşken de çalışır", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    const response = await visit("tema=koyu");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-security-policy")).toContain("nonce-");
    expect(fake.state.calls).toEqual([]);
  });

  it("geçerli oturumu yenilemez", async () => {
    const response = await visit(await signIn());
    expect(sessionCookies(response)).toEqual([]);
  });

  it("süresi dolan oturumu yeniler; çerez httpOnly, SameSite=Lax ve 7 günlük olur", async () => {
    fake.state.tokenLifetime = -60;
    const cookie = await signIn();
    fake.state.tokenLifetime = 3600;
    const response = await visit(cookie);
    const [written] = sessionCookies(response);
    expect(written).toMatchObject({ httpOnly: true, sameSite: "lax", maxAge: 604800, path: "/" });
    expect(cookie).not.toContain(written.value);
    // Sayfa da eski değil yeni çerezi görür.
    expect(response.headers.get("x-middleware-request-cookie")).toContain(written.value);
    expect(response.headers.get("cache-control")).toContain("no-store");
    expect(response.headers.get("content-security-policy")).toContain("nonce-");
  });

  it("iptal edilmiş ve süresi dolmuş oturumun çerezini siler", async () => {
    fake.state.tokenLifetime = -60;
    const cookie = await signIn();
    fake.endAllSessions();
    const written = sessionCookies(await visit(cookie));
    expect(written.length).toBeGreaterThan(0);
    expect(written.every(({ value, maxAge }) => value === "" && maxAge === 0)).toBe(true);
  });

  it("bozuk oturum çerezi sayfayı düşürmez", async () => {
    expect((await visit("sb-127-auth-token=bozuk")).status).toBe(200);
  });
});

it("sahte sunucu yanlış parolayı reddeder", async () => {
  const client = createClient(fake.url, "x", { auth: { persistSession: false } });
  const { error } = await client.auth.signInWithPassword({ email, password: "yanlis" });
  expect(error?.code).toBe("invalid_credentials");
});
