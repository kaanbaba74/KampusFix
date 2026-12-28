import { NextRequest } from "next/server";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { authMessages } from "@/features/auth/messages";
import { createRequest } from "@/features/requests/actions";
import { requestMessages } from "@/features/requests/messages";
import { getOwnRequestPage } from "@/features/requests/own-requests";
import { getCurrentUser } from "@/lib/auth";
import { refreshSession } from "@/lib/supabase/refresh-session";
import { describeCall } from "@/lib/supabase/timed-fetch";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar } from "./next-mocks";

vi.mock("@/lib/supabase/time-limits", () => ({ timeLimits: { call: 400, upload: 400, session: 400, slow: 200 } }));
vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
// Bekleme süreleri testte kısaltılır; kalan pay yavaş test makinesi içindir.
const limit = 2_000;
let fake: FakeSupabase;
let lines: string[];

beforeAll(async () => {
  fake = await startFakeSupabase();
  fake.roles.set(fake.addUser(email, password).id, "student");
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  lines = [];
  for (const level of ["warn", "error"] as const) vi.spyOn(console, level).mockImplementation((line) => void lines.push(String(line)));
  fake.state.hang = null;
  fake.state.tokenLifetime = 3600;
  jar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const login = () => expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
const events = () => lines.filter((line) => line.startsWith("{")).map((line) => JSON.parse(line).event);
async function timed<Result>(run: () => Promise<Result>) {
  const start = performance.now();
  const result = await run().catch((error: unknown) => error);
  return { result, ms: performance.now() - start };
}
const visit = () =>
  new NextRequest("http://localhost:3000/panel", {
    headers: { cookie: [...jar.values()].map(({ name, value }) => `${name}=${value}`).join("; ") },
  });

describe("Supabase yanıt vermezse", () => {
  it("oturum denetimi beklemeyi bırakır; kullanıcı çıkış yapmış sayılmaz", async () => {
    await login();
    fake.state.hang = "/user";
    const { result, ms } = await timed(getCurrentUser);
    expect(String(result)).toContain("Supabase Auth");
    expect(ms).toBeLessThan(limit);
    expect(jar.size).toBeGreaterThan(0);
  });

  it("liste okuma bir kez denenir ve hata ekranına düşer", async () => {
    await login();
    fake.state.hang = "/rest/v1/requests";
    fake.state.calls.length = 0;
    const { result, ms } = await timed(() => getOwnRequestPage({ page: 1 }));
    expect(String(result)).toContain("Talepler okunamadı");
    expect(ms).toBeLessThan(limit);
    expect(fake.state.calls.filter(({ path }) => path === "/rest/v1/requests")).toHaveLength(1);
    expect(events()).toContain("supabase.timeout");
  });

  it("giriş ve talep formu genel mesajla döner, yazılanlar korunur", async () => {
    fake.state.hang = "/token";
    const signInResult = await timed(() => signIn({}, form({ email, password })));
    expect(signInResult.result).toMatchObject({ message: authMessages.unavailable });
    expect(signInResult.ms).toBeLessThan(limit);

    fake.state.hang = null;
    await login();
    fake.state.hang = "/rest/v1/requests";
    const values = { category: "electrical", location: "A Blok", title: "Lamba yanmıyor", description: "Koridordaki lamba yanmıyor.", priority: "normal" };
    const submissionId = crypto.randomUUID();
    const { result } = await timed(() => createRequest({ submissionId }, form({ ...values, submissionId })));
    // Aynı numarayla tekrar gönderilebilir; talep bu arada açılmışsa ikincisi açılmaz.
    expect(result).toMatchObject({ message: requestMessages.unavailable, values, submissionId });
    expect(lines.join()).not.toMatch(/Lamba|ogrenci@|uzun-bir-parola/);
  });

  it.each([
    ["yanıt yok", () => void (fake.state.hang = "/token")],
    ["bağlantı yok", () => vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:1")],
  ])("süresi dolmuş oturum yarım dakika denenmez, silinmez: %s", async (_name, breakService) => {
    fake.state.tokenLifetime = -10;
    await login();
    const request = visit();
    breakService();
    const { result, ms } = await timed(() => refreshSession(request));
    expect(result).toMatchObject({ signedOut: false });
    expect(ms).toBeLessThan(limit);
    expect(events()).toContain("supabase.session_timeout");
  });
});

it("çağrı adı kimlik, süzgeç ve dosya adı içermez", () => {
  const base = "https://x.supabase.co";
  expect(describeCall(`${base}/rest/v1/requests?id=eq.1&title=eq.Lamba`)).toBe("rest/requests");
  expect(describeCall(`${base}/rest/v1/rpc/get_users`)).toBe("rest/rpc/get_users");
  expect(describeCall(`${base}/auth/v1/token?grant_type=password`)).toBe("auth/token");
  expect(describeCall(`${base}/storage/v1/object/request-photos/gizli.webp`)).toBe("storage/object");
});

it("gerçek süreler kullanıcıyı 10 saniyeden fazla bekletmez", async () => {
  const { timeLimits } = await vi.importActual<typeof import("@/lib/supabase/time-limits")>("@/lib/supabase/time-limits");
  // Süresi dolmuş oturum önce proxy'de, sonra sayfada denetlenir.
  expect(timeLimits.session * 2).toBeLessThanOrEqual(10_000);
  expect(timeLimits.call).toBeLessThanOrEqual(timeLimits.session);
});
