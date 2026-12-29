import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { requestPasswordReset, resetPassword, signIn, signUp } from "@/features/auth/actions";
import { authMessages } from "@/features/auth/messages";
import type { AuthFormAction } from "@/features/auth/form-state";
import { isRateLimited } from "@/lib/rate-limit";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { startFakeUpstash } from "./fake-upstash";
import { form, jar, requestHeaders } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const token = "sahte-sayac-degeri";
const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
let supabase: FakeSupabase;
let upstash: Awaited<ReturnType<typeof startFakeUpstash>>;
let log: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  supabase = await startFakeSupabase();
  supabase.addUser(email, password);
  upstash = await startFakeUpstash(token);
});
afterAll(() => Promise.all([supabase.close(), upstash.close()]));
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-29T10:00:00Z") });
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", supabase.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  vi.stubEnv("UPSTASH_REDIS_REST_URL", upstash.url);
  vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", token);
  log = vi.spyOn(console, "warn").mockImplementation(() => {});
  supabase.state.calls.length = 0;
  upstash.counters.clear();
  upstash.state.mode = "ok";
  upstash.state.requests = 0;
  requestHeaders.set("x-forwarded-for", "203.0.113.1");
  jar.clear();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const from = (ip: string) => requestHeaders.set("x-forwarded-for", ip);
async function allowedCount(attempts: number, account = email) {
  let allowed = 0;
  for (let n = 0; n < attempts; n++) if (!(await isRateLimited("signIn", account))) allowed++;
  return allowed;
}

describe("sayaç", () => {
  it("aynı IP ve hesap için onuncu denemeden sonra durdurur, 15 dakika sonra yeniden açar", async () => {
    expect(await allowedCount(12)).toBe(10);
    vi.setSystemTime(new Date("2026-12-29T10:15:01Z"));
    expect(await isRateLimited("signIn", email)).toBe(false);
    expect(new Set(upstash.state.expiries)).toEqual(new Set([900]));
    expect(log).not.toHaveBeenCalled();
  });

  it("bir IP'nin takıldığı hesaba sahibi başka IP'den girebilir; dağıtık deneme ise durur", async () => {
    await allowedCount(12);
    from("203.0.113.2");
    expect(await isRateLimited("signIn", email)).toBe(false);
    for (let n = 3; n <= 50; n++) {
      from(`203.0.113.${n}`);
      await isRateLimited("signIn", email);
    }
    from("203.0.113.99");
    expect(await isRateLimited("signIn", email)).toBe(true);
  });

  it("tek IP çok sayıda hesabı deneyemez", async () => {
    const results = [];
    for (let n = 0; n < 101; n++) results.push(await isRateLimited("signIn", `kisi${n}@example.test`));
    expect(results.indexOf(true)).toBe(100);
  });

  it("istemcinin başlığın başına eklediği adres sınırı aşmaz", async () => {
    for (let n = 0; n < 10; n++) {
      from(`198.51.100.${n}, 203.0.113.1`);
      await isRateLimited("signIn", email);
    }
    from("198.51.100.200, 203.0.113.1");
    expect(await isRateLimited("signIn", email)).toBe(true);
  });

  it("staging ve üretim aynı sayaç servisini kullansa da sayaçları ayrıdır", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    for (let i = 0; i < 11; i++) await isRateLimited("signIn", email);
    expect(await isRateLimited("signIn", email)).toBe(true);
    vi.stubEnv("VERCEL_ENV", "production");
    expect(await isRateLimited("signIn", email)).toBe(false);
  });

  it("servise e-posta ve IP açık yazılmaz", async () => {
    await isRateLimited("signIn", email);
    const keys = [...upstash.counters.keys()].join();
    expect(upstash.counters.size).toBe(3);
    expect(keys).not.toContain("ogrenci");
    expect(keys).not.toContain("203.0.113");
  });
});

describe("servis yokken", () => {
  it.each([
    ["ayar yok", () => vi.stubEnv("UPSTASH_REDIS_REST_URL", "")],
    ["ulaşılamıyor", () => vi.stubEnv("UPSTASH_REDIS_REST_URL", "http://127.0.0.1:1")],
    ["anahtar yanlış", () => vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "yanlis")],
    ["hata veriyor", () => void (upstash.state.mode = "error")],
    ["bozuk yanıt veriyor", () => void (upstash.state.mode = "garbage")],
  ])("aynı sınır bellekte uygulanır: %s", async (_name, breakService) => {
    breakService();
    expect(await allowedCount(12)).toBe(10);
  });

  it("yanıt vermeyen servis isteği bir saniyeden fazla bekletmez", async () => {
    upstash.state.mode = "hang";
    const start = performance.now();
    expect(await isRateLimited("signIn", email)).toBe(false);
    expect(performance.now() - start).toBeLessThan(3000);
  });

  it("logda bir kez uyarır; anahtar, adres ve e-posta yazmaz", async () => {
    vi.setSystemTime(new Date("2026-12-29T11:00:00Z"));
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "yanlis-gizli");
    await allowedCount(3);
    expect(log).toHaveBeenCalledOnce();
    expect(JSON.parse(String(log.mock.calls[0][0]))).toEqual({
      time: "2026-12-29T11:00:00.000Z",
      level: "warn",
      event: "rateLimit.memoryFallback",
      reason: "Error HTTP 401",
    });
  });
});

describe("hesap işlemleri", () => {
  it.each<[string, AuthFormAction, Record<string, string>, number, string]>([
    ["giriş", signIn, { email, password: "yanlis-parola" }, 10, "/token"],
    ["kayıt", signUp, { email: "yeni@example.test", password }, 5, "/signup"],
    ["parola sıfırlama isteği", requestPasswordReset, { email }, 5, "/recover"],
  ])("%s sınırdan sonra Supabase'e gitmez", async (_name, action, fields, limit, path) => {
    for (let n = 0; n < limit; n++) expect((await action({}, form(fields))).message).not.toBe(authMessages.tooManyRequests);
    supabase.state.calls.length = 0;
    // Büyük harf ve boşluk aynı hesabı yeni saydırmaz.
    const state = await action({}, form({ ...fields, email: ` ${fields.email.toUpperCase()} ` }));
    expect(state.message).toBe(authMessages.tooManyRequests);
    expect(supabase.state.calls.filter((call) => call.path === path)).toEqual([]);
  });

  it("yeni parola kaydı IP başına sınırlıdır", async () => {
    const save = () => resetPassword({}, form({ code: "uydurma", password }));
    for (let n = 0; n < 60; n++) expect((await save()).message).toBe(authMessages.resetLinkInvalid);
    expect((await save()).message).toBe(authMessages.tooManyRequests);
  });

  it("sınır yanıtı hesabın varlığını belli etmez", async () => {
    const answers = [];
    for (const address of [email, "yok@example.test"]) {
      const states = [];
      for (let n = 0; n < 6; n++) {
        const { message, done } = await requestPasswordReset({}, form({ email: address }));
        states.push({ message, done });
      }
      answers.push(states);
    }
    expect(answers[1]).toEqual(answers[0]);
  });

  it("geçersiz form sınırı harcamaz", async () => {
    for (let n = 0; n < 20; n++) await signIn({}, form({ email: "bozuk", password }));
    expect(upstash.state.requests).toBe(0);
  });
});
