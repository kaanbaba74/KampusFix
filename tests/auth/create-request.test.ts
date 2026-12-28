import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { createRequest } from "@/features/requests/actions";
import { requestMessages } from "@/features/requests/messages";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
const path = "/rest/v1/requests";
const created = { to: "/panel/talepler?bildirim=talep-acildi" };
const valid = {
  category: "electrical",
  location: "A Blok 2. kat",
  title: "Lamba yanmıyor",
  description: "Koridordaki lamba iki gündür yanmıyor.",
  priority: "high",
};
let fake: FakeSupabase;
let me: string;
let other: string;
let submissionId: string;
let log: ReturnType<typeof vi.spyOn>;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
  other = fake.addUser("baskasi@example.test", password).id;
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  log = vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.requests.length = 0;
  fake.roles.clear();
  jar.clear();
  submissionId = randomUUID();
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
const send = (fields: Record<string, string> = {}) =>
  createRequest({ submissionId: "" }, form({ ...valid, submissionId, ...fields }));
const databaseCalls = () => fake.state.calls.filter((call) => call.path === path);

describe("talep açma", () => {
  it("geçerli talebi oturum sahibi adına kaydeder ve listeye yönlendirir", async () => {
    await login();
    await expect(send()).rejects.toMatchObject(created);
    expect(fake.requests).toMatchObject([{ ...valid, created_by: me, status: "new", submission_id: submissionId }]);
    expect(Object.keys(databaseCalls()[0].body).sort()).toEqual([...Object.keys(valid), "photo_id", "submission_id"].sort());
  });

  it("oturumsuz gönderim girişe yönlenir, hiçbir şey yazmaz", async () => {
    fake.state.calls.length = 0;
    await expect(send()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    expect(fake.state.calls).toEqual([]);
  });

  it.each(["staff", "admin", "bilinmeyen"])("%s rolü talep açamaz", async (role) => {
    await login(role);
    await expect(send()).rejects.toThrow(NotFoundError);
    expect(databaseCalls()).toEqual([]);
  });

  it.each([
    ["created_by", () => other],
    ["status", () => "closed"],
    ["assigned_to", () => other],
    ["id", () => randomUUID()],
    ["role", () => "admin"],
    ["submission_id", () => randomUUID()],
  ])("izinsiz %s alanı gelirse istek veritabanına ulaşmaz", async (field, value) => {
    await login();
    expect(await send({ [field]: value() })).toMatchObject({ message: requestMessages.invalidForm });
    expect(databaseCalls()).toEqual([]);
  });

  it("Next.js'in kendi form alanları izinsiz sayılmaz", async () => {
    await login();
    await expect(send({ $ACTION_KEY: "x", "$ACTION_1:0": "{}" })).rejects.toMatchObject(created);
  });

  it("geçersiz veri veritabanına ulaşmaz; yazılanlar ve gönderim numarası korunur", async () => {
    await login();
    const typed = { category: "yok", location: " ", title: "abc", description: "x".repeat(2001), priority: "acil" };
    const state = await send(typed);
    expect(Object.keys(state.fieldErrors!).sort()).toEqual(Object.keys(typed).sort());
    expect(state).toMatchObject({ values: typed, submissionId, message: requestMessages.checkFields });
    const empty = await createRequest({ submissionId }, new FormData());
    expect(Object.keys(empty.fieldErrors!)).toHaveLength(5);
    expect(databaseCalls()).toEqual([]);
  });

  it("gönderim numarası yoksa veya bozuksa kaydetmez, yeni numara verir", async () => {
    await login();
    const state = await send({ submissionId: "1' or '1'='1" });
    expect(state.message).toBe(requestMessages.invalidForm);
    expect(databaseCalls()).toEqual([]);
    await expect(send({ submissionId: state.submissionId })).rejects.toMatchObject(created);
  });

  it("HTML ve SQL metni düz veri olarak kaydedilir", async () => {
    await login();
    const text = `<script>alert(1)</script> '); drop table requests; --`;
    await expect(send({ title: text, location: text, description: text })).rejects.toMatchObject(created);
    expect(fake.requests).toMatchObject([{ title: text, location: text, description: text }]);
  });
});

describe("çift gönderim", () => {
  it("aynı anda ve arka arkaya gelen aynı form tek talep açar, hepsi başarı görür", async () => {
    await login();
    const results = await Promise.allSettled([send(), send(), send()]);
    for (const result of results) expect(result).toMatchObject({ status: "rejected", reason: created });
    await expect(send()).rejects.toMatchObject(created);
    expect(fake.requests).toHaveLength(1);
  });

  it("aynı numarayla farklı içerik sessizce kaybolmaz; yeniden gönderilince ayrı talep olur", async () => {
    await login();
    await expect(send()).rejects.toMatchObject(created);
    const state = await send({ title: "Musluk akıtıyor" });
    expect(state).toMatchObject({ message: requestMessages.usedForm, values: { title: "Musluk akıtıyor" } });
    expect(fake.requests).toHaveLength(1);
    await expect(send({ title: "Musluk akıtıyor", submissionId: state.submissionId })).rejects.toMatchObject(created);
    expect(fake.requests).toHaveLength(2);
  });
});

describe("sık istek ve hata", () => {
  it("altıncı talep kaydedilmez; beşincinin tekrarı yine başarı sayılır", async () => {
    await login();
    for (let n = 0; n < 5; n++) {
      submissionId = randomUUID();
      await expect(send()).rejects.toMatchObject(created);
    }
    await expect(send()).rejects.toMatchObject(created);
    submissionId = randomUUID();
    expect(await send()).toMatchObject({ message: requestMessages.tooManyRequests, values: valid });
    expect(fake.requests).toHaveLength(5);
  });

  it("veritabanındaki günlük sınırı ayrı söyler", async () => {
    await login();
    fake.state.failNext = { path, status: 429, code: "PT429" };
    expect(await send()).toMatchObject({ message: requestMessages.dailyLimit, values: valid });
  });

  it("veritabanı hatasında genel mesaj verir, loga içerik yazmaz; aynı numarayla tekrar denenebilir", async () => {
    await login();
    log.mockClear();
    fake.state.failNext = { path, status: 500, code: "XX000" };
    const state = await send();
    expect(state).toEqual({ submissionId, values: valid, message: requestMessages.unavailable });
    const lines = log.mock.calls.flat().map((line: unknown) => JSON.parse(String(line)));
    expect(lines.map(({ event, code, call }: Record<string, string>) => [event, code ?? call])).toEqual([
      ["supabase.failed", "rest/requests"],
      ["requests.createRequest", "XX000"],
    ]);
    await expect(send()).rejects.toMatchObject(created);
    expect(fake.requests).toHaveLength(1);
  });
});
