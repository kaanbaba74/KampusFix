import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { addComment } from "@/features/requests/comment-actions";
import { commentMessages } from "@/features/requests/messages";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const email = "ogrenci@example.test";
const password = "uzun-bir-parola";
const path = "/rest/v1/request_comments";
const body = "Lamba hâlâ yanmıyor.";
const sent = { sent: true, message: commentMessages.sent };
let fake: FakeSupabase;
let me: string;
let other: string;
let requestId: string;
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
  fake.comments.length = 0;
  fake.roles.clear();
  jar.clear();
  requestId = fake.addRequest(me, 1).id;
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
  addComment({ submissionId: "" }, form({ requestId, submissionId, body, ...fields }));
const written = () => fake.state.calls.filter((call) => call.path === path);

describe("yorum ekleme", () => {
  it.each(["student", "staff", "admin"])("%s yorumu oturumdaki kişi adına kaydedilir", async (role) => {
    await login(role);
    const state = await send({ body: `  ${body}\r\nİkinci satır ` });
    expect(state).toMatchObject(sent);
    expect(state.submissionId).not.toBe(submissionId);
    expect(fake.comments).toMatchObject([{ request_id: requestId, author_id: me, body: `${body}\nİkinci satır` }]);
    expect(Object.keys(written()[0].body).sort()).toEqual(["body", "request_id", "submission_id"]);
  });

  it("oturumsuz gönderim girişe yönlenir, hiçbir şey yazmaz", async () => {
    fake.state.calls.length = 0;
    await expect(send()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    expect(fake.state.calls).toEqual([]);
  });

  it("başkasının, olmayan ve bozuk kimlikli talebe yazılamaz; kapalı olduğu da anlaşılmaz", async () => {
    const open = fake.addRequest(other, 2).id;
    const closed = fake.addRequest(other, 3, { status: "closed" }).id;
    await login();
    for (const id of [open, closed, randomUUID(), "1' or '1'='1", ""]) {
      await expect(send({ requestId: id })).rejects.toThrow(NotFoundError);
    }
    expect(written()).toEqual([]);
  });

  it.each(["author_id", "authorId", "author_name", "created_at", "role", "request_id"])(
    "sahte %s alanı gelirse istek reddedilir",
    async (field) => {
      await login();
      expect(await send({ [field]: other })).toMatchObject({ message: commentMessages.invalidForm, body });
      expect(written()).toEqual([]);
    },
  );

  it("Next.js'in kendi form alanları izinsiz sayılmaz", async () => {
    await login();
    expect(await send({ $ACTION_KEY: "x" })).toMatchObject(sent);
  });

  it.each([
    ["boş", ""],
    ["yalnızca boşluk", " \n\t "],
    ["görünmez karakter", "\u200b\u200b"],
    ["yazı yönünü değiştiren", "ters \u202emetin"],
    ["1001 karakter", "a".repeat(1001)],
    ["çok uzun", "a".repeat(50_000)],
  ])("%s yorum reddedilir", async (_name, text) => {
    await login();
    const state = await send({ body: text });
    expect(state).toMatchObject({ message: commentMessages.checkBody, submissionId, body: text.slice(0, 10_000) });
    expect(state.bodyError).toMatch(/^Yorum/);
    expect(written()).toEqual([]);
  });

  it("metin yerine dosya gelirse reddedilir", async () => {
    await login();
    const data = form({ requestId, submissionId });
    data.set("body", new File(["x"], "x.txt"));
    expect(await addComment({ submissionId: "" }, data)).toMatchObject({ message: commentMessages.checkBody });
    expect(written()).toEqual([]);
  });

  it("1000 karakter ve HTML düz veri olarak kaydedilir", async () => {
    await login();
    const html = `<img src=x onerror=alert(1)> '); drop table requests; --`;
    expect(await send({ body: html })).toMatchObject(sent);
    submissionId = randomUUID();
    expect(await send({ body: "💡".repeat(999) + "a" })).toMatchObject(sent);
    expect(fake.comments[0].body).toBe(html);
  });

  it("kapalı talebe yazılamaz, yazılan metin korunur; çözülmüş talebe yazılır", async () => {
    await login();
    fake.requests[0].status = "closed";
    expect(await send()).toEqual({ submissionId, body, message: commentMessages.closed });
    expect(fake.comments).toEqual([]);
    fake.requests[0].status = "resolved";
    expect(await send()).toMatchObject(sent);
  });
});

describe("çift gönderim", () => {
  it("aynı anda ve sonradan gelen aynı form tek yorum ekler, hepsi başarı görür", async () => {
    await login();
    for (const state of await Promise.all([send(), send(), send()])) expect(state).toMatchObject(sent);
    fake.requests[0].status = "closed";
    expect(await send()).toMatchObject(sent);
    expect(fake.comments).toHaveLength(1);
  });

  it("yanıt kaybolursa tekrar gönderim ikinci yorum eklemez", async () => {
    await login();
    fake.state.loseNextInsertReply = true;
    expect(await send()).toEqual({ submissionId, body, message: commentMessages.unavailable });
    expect(await send()).toMatchObject(sent);
    expect(fake.comments).toHaveLength(1);
  });

  it("aynı numarayla farklı metin sessizce kaybolmaz", async () => {
    await login();
    await send();
    const state = await send({ body: "Başka yorum" });
    expect(state).toMatchObject({ message: commentMessages.usedForm, body: "Başka yorum" });
    expect(fake.comments).toHaveLength(1);
    expect(await send({ body: "Başka yorum", submissionId: state.submissionId })).toMatchObject(sent);
    expect(fake.comments).toHaveLength(2);
  });

  it("gönderim numarası bozuksa kaydetmez, yeni numara verir", async () => {
    await login();
    const state = await send({ submissionId: "x" });
    expect(state.message).toBe(commentMessages.invalidForm);
    expect(await send({ submissionId: state.submissionId })).toMatchObject(sent);
  });
});

describe("sık istek ve hata", () => {
  it("on altıncı yorum kaydedilmez; on beşincinin tekrarı başarı sayılır", async () => {
    await login();
    for (let n = 0; n < 15; n++) {
      submissionId = randomUUID();
      expect(await send()).toMatchObject(sent);
    }
    expect(await send()).toMatchObject(sent);
    submissionId = randomUUID();
    expect(await send()).toEqual({ submissionId, body, message: commentMessages.tooMany });
    expect(fake.comments).toHaveLength(15);
  });

  it.each([
    [429, "PT429", commentMessages.dailyLimit],
    [409, "PT409", commentMessages.closed],
    [403, "42501", commentMessages.unavailable],
    [500, "XX000", commentMessages.unavailable],
  ])("veritabanı hatası %s %s genel mesajla döner, metin korunur ve loga yazılmaz", async (status, code, message) => {
    await login();
    log.mockClear();
    fake.state.failNext = { path, status, code };
    expect(await send()).toEqual({ submissionId, body, message });
    expect(log.mock.calls.flat().join("\n")).not.toContain("Lamba");
  });
});
