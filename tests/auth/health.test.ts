import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";

vi.mock("next/server", () => ({ connection: async () => {} }));

let fake: FakeSupabase;
let lines: string[];
beforeAll(async () => {
  fake = await startFakeSupabase();
});
afterAll(() => fake.close());
beforeEach(() => {
  // Saklanan sonuç testler arasında kalmasın diye modül yeniden yüklenir.
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  lines = [];
  vi.spyOn(console, "error").mockImplementation((line) => void lines.push(String(line)));
  fake.state.calls.length = 0;
  fake.state.failNext = null;
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
const load = async () => (await import("@/app/saglik/route")).GET;

it("çalışırken 200 döner; çok sayıda istek Supabase'e tek çağrı olarak gider, 10 saniye sonra yenilenir", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const GET = await load();
  const responses = await Promise.all(Array.from({ length: 30 }, GET));
  expect(responses.every(({ status }) => status === 200)).toBe(true);
  expect(await responses[0].json()).toEqual({ durum: "calisiyor" });
  expect(responses[0].headers.get("Cache-Control")).toBe("no-store");
  expect(fake.state.calls).toHaveLength(1);
  vi.setSystemTime(Date.now() + 10_001);
  await GET();
  expect(fake.state.calls).toHaveLength(2);
});

it.each([
  ["veritabanı hata veriyor", () => void (fake.state.failNext = { path: "/rest", status: 500, code: "XX000" })],
  ["ulaşılamıyor", () => vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:1")],
  ["ayar yok", () => vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "")],
])("sorunda 503 döner ve nedenini söylemez: %s", async (_name, breakService) => {
  breakService();
  const response = await (await load())();
  expect(response.status).toBe(503);
  expect(await response.json()).toEqual({ durum: "sorun-var" });
  expect(lines.some((line) => JSON.parse(line).event === "health.failed")).toBe(true);
  expect(lines.join()).not.toContain("sb_publishable");
});
