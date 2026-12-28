import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import PanelPage from "@/app/panel/page";
import ProfilePage from "@/app/panel/profil/page";
import RequestsPage from "@/app/panel/talepler/page";
import NewRequestPage from "@/app/panel/talepler/yeni/page";
import { signIn } from "@/features/auth/actions";
import { startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { form, jar, NotFoundError } from "./next-mocks";

vi.mock("next/headers", async () => (await import("./next-mocks")).headersMock());
vi.mock("next/navigation", async () => (await import("./next-mocks")).navigationMock());

const email = "kisi@example.test";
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
  fake.roles.clear();
  jar.clear();
});
afterEach(() => vi.unstubAllEnvs());

async function login(role: string) {
  fake.roles.set(me, role);
  await expect(signIn({}, form({ email, password }))).rejects.toMatchObject({ to: "/panel" });
}

// Rol, adresten de istenebilir; sayfa bunu dikkate almamalı.
const searchParams = Promise.resolve({ role: "student", rol: "student" });
const studentPages: [string, () => Promise<unknown>][] = [
  ["/panel/talepler", () => RequestsPage({ searchParams })],
  ["/panel/talepler/yeni", () => NewRequestPage()],
];
const allPages: typeof studentPages = [["/panel", () => PanelPage()], ["/panel/profil", () => ProfilePage()], ...studentPages];

describe("panel sayfalarının erişimi", () => {
  it.each(allPages)("%s oturumsuz açılmaz", async (_path, open) => {
    await expect(open()).rejects.toMatchObject({ to: "/giris?durum=giris-gerekli" });
  });

  it.each(allPages)("%s öğrenciye açılır", async (_path, open) => {
    await login("student");
    expect(await open()).toBeTruthy();
  });

  it.each(["staff", "admin"])("öğrenci sayfaları %s rolüne kapalı", async (role) => {
    await login(role);
    for (const [, open] of studentPages) await expect(open()).rejects.toThrow(NotFoundError);
    expect(await PanelPage()).toBeTruthy();
    expect(await ProfilePage()).toBeTruthy();
  });
});
