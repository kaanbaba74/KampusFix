import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signUp } from "@/features/auth/actions";
import { authMessages } from "@/features/auth/messages";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const password = "uzun-bir-parola";
let fake: FakeSupabase;
let log: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  fake = await startFakeSupabase();
  fake.addUser("kayitli@example.test", password);
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.stubEnv("SITE_URL", "http://localhost:3000");
  fake.state.calls.length = 0;
  fake.state.mails.length = 0;
  fake.state.failNext = null;
  jar.clear();
  log = vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const submit = (fields: Record<string, string>) => signUp({}, form(fields));

describe("kayıt", () => {
  it("e-postayı küçük harfe çevirip kırpar, onay bağlantısı yollar, oturum açmaz", async () => {
    expect(await submit({ email: "  Yeni@Example.test ", password })).toEqual({ done: authMessages.signUpDone });
    expect(fake.state.mails).toMatchObject([{ kind: "signup", email: "yeni@example.test" }]);
    expect(jar.size).toBe(0);
  });

  it("istemcinin gönderdiği rol ve ek alanlar Supabase'e gitmez", async () => {
    await submit({ email: "rol@example.test", password, role: "admin", data: '{"role":"admin"}', full_name: "X" });
    const { body } = fake.state.calls.find(({ path }) => path === "/signup")!;
    expect(body.data).toEqual({});
    expect(JSON.stringify(body)).not.toContain("admin");
  });

  it("kayıtlı e-posta yeni e-postayla aynı yanıtı alır", async () => {
    const existing = await submit({ email: "kayitli@example.test", password });
    const fresh = await submit({ email: "yepyeni@example.test", password });
    expect(existing).toEqual(fresh);
  });

  it.each([
    [422, "user_already_exists"],
    [422, "email_exists"],
    [429, "over_email_send_rate_limit"],
    [400, "email_address_not_authorized"],
    [500, "unexpected_failure"],
    [503, "unexpected_failure"],
  ])("hesaba bağlı olabilecek hata (%i %s) başarıdan ayırt edilemez, loga yalnızca kod yazılır", async (status, code) => {
    fake.state.failNext = { path: "/signup", status, code };
    expect(await submit({ email: "gizli@example.test", password })).toEqual({ done: authMessages.signUpDone });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('"event":"auth.signUp"'));
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/gizli|uzun-bir/);
  });

  it("hesaptan bağımsız hataları söyler; parolayı geri göndermez", async () => {
    fake.state.failNext = { path: "/signup", status: 429, code: "over_request_rate_limit" };
    const limited = await submit({ email: "a@example.test", password });
    expect(limited).toEqual({ email: "a@example.test", message: authMessages.tooManyRequests });
    fake.state.failNext = { path: "/signup", status: 422, code: "weak_password" };
    expect((await submit({ email: "a@example.test", password })).message).toBe(authMessages.weakPassword);
  });

  it("Supabase'e ulaşılamazsa bunu söyler", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:1");
    expect((await submit({ email: "a@example.test", password })).message).toBe(authMessages.unavailable);
  });

  it.each([
    [{ email: "eposta-degil", password }, "email"],
    [{ password }, "email"],
    [{ email: "a@example.test", password: "kisa" }, "password"],
    [{ email: "a@example.test", password: "ğ".repeat(37) }, "password"],
    [{ email: "a@example.test" }, "password"],
  ])("geçersiz girdiyi Supabase'e göndermeden reddeder (%#)", async (fields, invalid) => {
    const state = await submit(fields as Record<string, string>);
    expect(Object.keys(state.fieldErrors ?? {})).toEqual([invalid]);
    expect(fake.state.calls).toEqual([]);
  });
});
