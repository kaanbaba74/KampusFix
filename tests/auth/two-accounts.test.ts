import { AsyncLocalStorage } from "node:async_hooks";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { GET as unreadCount } from "@/app/panel/bildirimler/sayi/route";
import { signIn } from "@/features/auth/actions";
import { getNotificationPage } from "@/features/notifications/own-notifications";
import { getOwnProfile } from "@/features/profile/own-profile";
import { getOwnRequestOverview, getOwnRequestPage } from "@/features/requests/own-requests";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form } from "./next-mocks";

// Aynı anda iki kişinin isteği işlenebilsin diye çerezler, gerçek sunucudaki gibi isteğe bağlıdır.
const browser = vi.hoisted(() => ({ current: undefined as unknown as AsyncLocalStorage<Map<string, string>> }));
browser.current = new AsyncLocalStorage();
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.1" }),
  cookies: async () => {
    const jar = browser.current.getStore()!;
    return { getAll: () => [...jar].map(([name, value]) => ({ name, value })), set: (name: string, value: string) => void jar.set(name, value) };
  },
}));
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const password = "uzun-bir-parola";
const people = ["ayse", "mehmet"].map((name) => ({ name, email: `${name}@example.test`, jar: new Map<string, string>() }));
let fake: FakeSupabase;

beforeAll(async () => {
  fake = await startFakeSupabase();
  people.forEach(({ name, email }, index) => {
    const { id } = fake.addUser(email, password);
    fake.roles.set(id, "student");
    fake.names.set(id, name);
    for (let n = 1; n <= 3 + index; n++) {
      const { id: request_id } = fake.addRequest(id, index * 10 + n, { title: `${name} ${n}` });
      fake.notifications.push({
        id: crypto.randomUUID(), recipient_id: id, kind: "request_status_changed", request_id,
        new_status: "progress", is_read: false, created_at: "2026-12-29T10:00:00Z",
      });
    }
  });
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
});
afterEach(() => vi.unstubAllEnvs());

it("aynı anda gelen iki kişinin istekleri birbirinin verisini görmez", async () => {
  for (const { email, jar } of people) {
    await expect(browser.current.run(jar, () => signIn({}, form({ email, password })))).rejects.toMatchObject({ to: "/panel" });
  }
  const read = async () => {
    const [page, overview, notes, profile, count] = await Promise.all([
      getOwnRequestPage({ page: 1 }), getOwnRequestOverview(), getNotificationPage(1), getOwnProfile(), unreadCount(),
    ]);
    expect(count.headers.get("Cache-Control")).toBe("private, no-store");
    const titles = [...page.requests, ...overview.open, ...notes.notifications.map(({ request }) => request!)].map(({ title }) => title);
    return { owners: [...new Set(titles.map((title) => title.split(" ")[0]))], email: profile.email, name: profile.fullName, ...(await count.json()) };
  };
  const results = await Promise.all(
    Array.from({ length: 20 }, (_, n) => people[n % 2]).map(async (person) => ({ person, seen: await browser.current.run(person.jar, read) })),
  );
  for (const { person, seen } of results) {
    expect(seen).toEqual({ owners: [person.name], email: person.email, name: person.name, count: person.name === "ayse" ? 3 : 4 });
  }
});

it("src altında istekler arası paylaşılan önbellek kullanılmaz", () => {
  const root = join(process.cwd(), "src");
  const shared = /unstable_cache|["']use cache|force-cache|force-static|cacheLife|cacheTag|next:\s*\{\s*revalidate|export const revalidate/;
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file));
  expect(files.filter((file) => shared.test(readFileSync(join(root, file), "utf8")))).toEqual([]);
});
