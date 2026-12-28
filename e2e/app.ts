import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { test as base, expect, type Page } from "@playwright/test";
import { startFakeSupabase, type FakeSupabase } from "../tests/auth/fake-supabase";

export { expect };
export type Role = "student" | "staff" | "admin";
export const password = "uzun-bir-parola";
export const appUrl = () => `http://127.0.0.1:${process.env.E2E_APP_PORT}`;

/** Sunucunun yazdığı her şey; gizli değer aramak için saklanır. */
type App = { fake: FakeSupabase; log: () => string };

/** Sunucunun HTML'i görünür görünmez tıklanan düğme, React bağlanmadan işe yaramayabilir; goto bağlanmayı da bekler. */
function waitForReact(page: Page) {
  const goto = page.goto.bind(page);
  page.goto = async (...args) => {
    const response = await goto(...args);
    await page.waitForFunction(() =>
      [...document.querySelectorAll("header select, main form")].every((element) => Object.keys(element).some((key) => key.startsWith("__react"))),
    );
    return response;
  };
  return page;
}

async function startApp(): Promise<App & { close: () => Promise<void> }> {
  const fake = await startFakeSupabase(Number(process.env.E2E_FAKE_PORT));
  const args = ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", process.env.E2E_APP_PORT!];
  const server = spawn(process.execPath, args, { env: { ...process.env, NODE_ENV: "production" } });
  let output = "";
  server.stdout.on("data", (chunk) => (output += chunk));
  server.stderr.on("data", (chunk) => (output += chunk));
  const exited = new Promise<void>((resolve) => server.once("exit", () => resolve()));
  const close = async () => {
    server.kill();
    await exited;
    await fake.close();
  };
  for (const end = Date.now() + 30_000; ; ) {
    if (server.exitCode !== null || Date.now() > end) {
      await close();
      throw new Error(`Uygulama açılmadı:\n${output}`);
    }
    const ready = await fetch(appUrl()).then(({ ok }) => ok, () => false);
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  return { fake, log: () => output, close };
}

/** Her test yeni kişi kullanır; testler birbirinin verisine ve istek sınırına dokunmaz. */
export function addPerson(fake: FakeSupabase, role: string, name = "Deneme Kişi") {
  const email = `${role}-${randomUUID().slice(0, 8)}@example.test`;
  const { id } = fake.addUser(email, password);
  fake.roles.set(id, role);
  fake.names.set(id, name);
  return { id, email, name, role };
}
export type Person = ReturnType<typeof addPerson>;

let requestNumber = 0;
export const addRequest = (fake: FakeSupabase, owner: string, fields: Parameters<FakeSupabase["addRequest"]>[2] = {}) =>
  fake.addRequest(owner, ++requestNumber, fields);

export async function signIn(page: Page, { email }: { email: string }) {
  await page.goto("/giris");
  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Parola", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL("**/panel");
  // İskelet gidince panelin istekleri bitmiştir; sonraki adıma karışmaz.
  await expect(page.locator("main .animate-pulse")).toHaveCount(0);
}

type Fixtures = {
  /** Yeni bir hesap açar ve sayfayı onunla giriş yapmış hâle getirir. */
  signedInAs: (role: Role, name?: string) => Promise<Person>;
  /** Ayrı çerezleri olan ikinci tarayıcı */
  otherDevice: Page;
  /** Bilerek hata üreten test, beklediği tarayıcı hatasını buraya yazar. */
  allowedErrors: RegExp[];
  watchBrowser: void;
};

export const test = base.extend<Fixtures, { app: App }>({
  app: [
    async ({}, provide) => {
      const { close, ...app } = await startApp();
      await provide(app);
      await close();
    },
    { scope: "worker", auto: true },
  ],
  baseURL: async ({}, provide) => provide(appUrl()),
  page: async ({ page }, provide) => provide(waitForReact(page)),
  otherDevice: async ({ browser, baseURL }, provide) => {
    const context = await browser.newContext({ baseURL });
    await provide(waitForReact(await context.newPage()));
    await context.close();
  },
  signedInAs: async ({ app, page }, provide) => {
    await provide(async (role, name) => {
      const person = addPerson(app.fake, role, name);
      await signIn(page, person);
      return person;
    });
  },
  allowedErrors: async ({}, provide) => provide([]),
  // CSP ihlali, hydration hatası veya yakalanmamış hata hangi testte çıkarsa çıksın o testi düşürür.
  watchBrowser: [
    async ({ context, allowedErrors }, provide) => {
      const problems: string[] = [];
      context.on("console", (message) => {
        // Sitenin simgesi yok; tarayıcı kendiliğinden ister ve 404 alır.
        if (message.type() === "error" && !message.location().url.endsWith("/favicon.ico")) problems.push(message.text());
      });
      context.on("weberror", (error) => problems.push(String(error.error())));
      await provide();
      expect(problems.filter((text) => !allowedErrors.some((allowed) => allowed.test(text)))).toEqual([]);
    },
    { auto: true },
  ],
});
