import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as unreadCountRoute } from "@/app/panel/bildirimler/sayi/route";
import { signIn } from "@/features/auth/actions";
import { markAllNotificationsRead, markNotificationRead, openNotification } from "@/features/notifications/actions";
import { notificationMessages as messages } from "@/features/notifications/messages";
import { getNotificationPage, getUnreadCount } from "@/features/notifications/own-notifications";
import { changeRequestStatus } from "@/features/requests/change-request";
import { startFakeSupabase, type FakeNotification, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const email = "kisi@example.test";
const password = "uzun-bir-parola";
const path = "/rest/v1/notifications";
let fake: FakeSupabase;
let me: string;
let other: string;

beforeAll(async () => {
  fake = await startFakeSupabase();
  me = fake.addUser(email, password).id;
  other = fake.addUser("diger@example.test", password).id;
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.spyOn(console, "error").mockImplementation(() => {});
  fake.state.failNext = null;
  fake.requests.length = 0;
  fake.notifications.length = 0;
  fake.roles.clear();
  jar.clear();
  fake.addRequest(me, 1);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

async function login(role = "student") {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
}
// n büyüdükçe bildirim yenileşir.
function add(n: number, fields: Partial<FakeNotification> = {}) {
  const row: FakeNotification = {
    id: randomUUID(),
    recipient_id: me,
    kind: "request_status_changed",
    request_id: fake.requests[0].id,
    new_status: "progress",
    is_read: false,
    created_at: new Date(Date.UTC(2026, 10, 1) + n * 60_000).toISOString(),
    ...fields,
  };
  fake.notifications.push(row);
  return row;
}

describe("okuma", () => {
  it("yalnızca kendi bildirimleri, yeniden eskiye, 20'şer; sayı yalnızca okunmamışlar", async () => {
    for (let n = 1; n <= 21; n++) add(n, { is_read: n === 1 });
    add(30, { recipient_id: other });
    await login();
    const first = await getNotificationPage(1);
    expect(first).toMatchObject({ hasNext: true, notifications: { length: 20 } });
    expect(first.notifications[0]).toMatchObject({ created_at: fake.notifications[20].created_at, request: { title: "Talep 1" } });
    expect(JSON.stringify(first)).not.toMatch(new RegExp(`${me}|${other}|recipient`));
    expect(await getNotificationPage(2)).toMatchObject({ hasNext: false, notifications: [{ is_read: true }] });
    expect(await getUnreadCount()).toBe(20);
    const response = await unreadCountRoute();
    expect(await response.json()).toEqual({ count: 20 });
    expect(response.headers.get("cache-control")).toBe("private, no-store");
  });

  it("liste okunamazsa boş gösterilmez; sayı okunamazsa menü bozulmaz", async () => {
    await login();
    fake.state.failNext = { path, status: 500, code: "XX000" };
    await expect(getNotificationPage(1)).rejects.toThrow("Bildirimler okunamadı");
    fake.state.failNext = { path, status: 500, code: "XX000" };
    expect(await getUnreadCount()).toBeNull();
  });
});

describe("okundu işaretleme", () => {
  const one = (id: string, extra = {}) => form({ notificationId: id, ...extra });

  it("tek bildirim okunur; açılınca kendi talebine gidilir", async () => {
    const [a, b] = [add(1), add(2)];
    await login();
    expect(await markNotificationRead({}, one(a.id))).toEqual({ done: true, message: messages.read });
    expect([a.is_read, b.is_read]).toEqual([true, false]);
    await expect(openNotification({}, one(b.id))).rejects.toMatchObject({ to: `/panel/talepler/${b.request_id}` });
    expect(b.is_read).toBe(true);
  });

  it("tümü: ekrandan sonra gelen ve başkasına ait bildirim değişmez", async () => {
    const [seen, later, foreign] = [add(1), add(3), add(1, { recipient_id: other })];
    await login();
    expect(await markAllNotificationsRead({}, form({ upTo: seen.created_at }))).toEqual({ done: true, message: messages.allRead });
    expect([seen.is_read, later.is_read, foreign.is_read]).toEqual([true, false, false]);
  });

  it("başkasının ve olmayan bildirim aynı yanıtı alır, hiçbir şey değişmez", async () => {
    const foreign = add(1, { recipient_id: other });
    await login("admin");
    for (const id of [foreign.id, randomUUID()]) {
      expect(await markNotificationRead({}, one(id))).toEqual({ message: messages.notFound });
      expect(await openNotification({}, one(id))).toEqual({ message: messages.notFound });
    }
    expect(foreign.is_read).toBe(false);
  });

  it("sahte veya bozuk alan veritabanına gitmez", async () => {
    const row = add(1);
    await login();
    fake.state.calls.length = 0;
    for (const data of [one("1"), one(row.id, { recipient_id: other }), one(row.id, { new_status: "closed" }), form({})]) {
      expect(await markNotificationRead({}, data)).toEqual({ message: messages.invalid });
      expect(await openNotification({}, data)).toEqual({ message: messages.invalid });
    }
    for (const data of [form({ upTo: "dün" }), form({ upTo: row.created_at, recipient_id: other })]) {
      expect(await markAllNotificationsRead({}, data)).toEqual({ message: messages.invalid });
    }
    expect(fake.state.calls.some((call) => call.path === path)).toBe(false);
  });

  it("oturumsuz ve rolü bilinmeyen hiçbirini yapamaz", async () => {
    const row = add(1);
    const runs = [
      () => markNotificationRead({}, one(row.id)),
      () => openNotification({}, one(row.id)),
      () => markAllNotificationsRead({}, form({ upTo: row.created_at })),
      () => getNotificationPage(1),
      () => unreadCountRoute(),
    ];
    for (const run of runs) await expect(run()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
    await login("bilinmeyen");
    for (const run of runs) await expect(run()).rejects.toThrow(NotFoundError);
    expect(row.is_read).toBe(false);
  });

  it("veritabanı hatası ayrıntı vermeden bildirilir", async () => {
    const row = add(1);
    await login();
    fake.state.failNext = { path, status: 500, code: "XX000" };
    expect(await markNotificationRead({}, one(row.id))).toEqual({ message: messages.failed });
    expect(row.is_read).toBe(false);
  });
});

it("uygulama bildirim eklemez; durum değişikliğinin bildirimi veritabanından gelir", async () => {
  fake.requests[0].created_by = other;
  await login("staff");
  fake.state.calls.length = 0;
  expect(await changeRequestStatus({ requestId: fake.requests[0].id, from: "new", to: "progress" })).toBe("changed");
  expect(fake.state.calls.some((call) => call.path === path)).toBe(false);
  expect(fake.notifications).toMatchObject([{ recipient_id: other, new_status: "progress" }]);
});
