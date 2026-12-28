import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { signIn } from "@/features/auth/actions";
import { changeMessages } from "@/features/requests/messages";
import { changeAssignee, changePriority, changeStatus } from "@/features/requests/team-actions";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const email = "personel@example.test";
const password = "uzun-bir-parola";
let fake: FakeSupabase;
let me: string;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.requests.length = 0;
  fake.addRequest("baskasi", 1);
  jar.clear();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function login(role: string) {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
}
const base = () => ({ requestId: fake.requests[0].id });
const status = (extra = {}) => changeStatus({}, form({ ...base(), from: "new", to: "progress", ...extra }));
const priority = (extra = {}) => changePriority({}, form({ ...base(), from: "normal", to: "high", ...extra }));
const assignee = (extra = {}) => changeAssignee({}, form({ ...base(), from: "", to: me, version: fake.requests[0].updated_at, ...extra }));

describe("işlem formları", () => {
  it("personel atar, önceliği değiştirir, talebi kapatır ve atamayı kaldırır", async () => {
    await login("staff");
    expect(await assignee()).toEqual({ done: true, message: changeMessages.assigneeChanged });
    expect(await priority()).toEqual({ done: true, message: changeMessages.priorityChanged });
    expect(await status({ to: "closed" })).toEqual({ done: true, message: changeMessages.statusChanged });
    expect(fake.requests[0]).toMatchObject({ assigned_to: me, priority: "high", status: "closed" });
    expect(await assignee({ from: me, to: "" })).toEqual({ done: true, message: changeMessages.assigneeRemoved });
    expect(fake.requests[0].assigned_to).toBeNull();
  });

  it("öğrenci hiçbirini çağıramaz", async () => {
    await login("student");
    for (const run of [status, priority, assignee]) await expect(run()).rejects.toThrow(NotFoundError);
    expect(fake.requests[0]).toMatchObject({ assigned_to: null, priority: "normal", status: "new" });
  });

  it("sahte alan, eksik alan ve dosya reddedilir", async () => {
    await login("staff");
    for (const run of [status, priority, assignee]) {
      expect(await run({ created_by: me })).toEqual({ message: changeMessages.invalid });
      expect(await run({ requestId: "" })).toEqual({ message: changeMessages.invalid });
    }
    const data = form({ ...base(), from: "new" });
    data.set("to", new File(["x"], "progress"));
    expect(await changeStatus({}, data)).toEqual({ message: changeMessages.invalid });
  });

  it("çakışmada kullanıcıya söylenir; bağlantı hatasında seçim korunur", async () => {
    await login("staff");
    fake.requests[0].priority = "low";
    expect(await priority()).toEqual({ message: changeMessages.changedMeanwhile });
    fake.state.failNext = { path: "/rest/v1/requests", status: 500, code: "XX000" };
    expect(await priority({ from: "low" })).toEqual({ message: changeMessages.failed, chosen: "high" });
  });
});
