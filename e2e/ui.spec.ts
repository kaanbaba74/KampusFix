import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import type { Page } from "@playwright/test";
import { addPerson, addRequest, expect, password, signIn, test, type Role } from "./app";
import type { FakeSupabase } from "../tests/auth/fake-supabase";

// axe-core ayrı paket olarak eklenmedi; eslint-config-next ile gelen ve lockfile'da sabitlenen sürümü kullanılır.
const fromEslint = createRequire(createRequire(`${process.cwd()}/package.json`).resolve("eslint-config-next"));
const axeSource = readFileSync(createRequire(fromEslint.resolve("eslint-plugin-jsx-a11y")).resolve("axe-core/axe.min.js"), "utf8");

type AxeResult = { violations: { id: string; nodes: { target: string[] }[] }[] };

async function expectAccessible(page: Page, name: string) {
  // Belirme animasyonu sürerken renkler yarı saydamdır; bitince ölçülür.
  await page.evaluate(() => Promise.allSettled(document.getAnimations().map(({ finished }) => finished)));
  await page.evaluate(axeSource);
  const violations = await page.evaluate(async () => {
    const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
    const { axe } = window as unknown as { axe: { run: (root: Document, options: object) => Promise<AxeResult> } };
    const result = await axe.run(document, { runOnly: tags });
    return result.violations.map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`);
  });
  expect(violations, name).toEqual([]);
}

async function expectFits(page: Page, name: string) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(extra, `${name}: yatay taşma`).toBeLessThanOrEqual(0);
}

/** Uzun ve boşluksuz metin, dar ekranda taşmayı en kolay gösterendir. */
function fill(fake: FakeSupabase, owner: string, viewer: string) {
  const long = "Çokuzunboşluksuzbaşlık".repeat(5);
  const request = addRequest(fake, owner, { title: long, location: long, description: long.repeat(3), assigned_to: null });
  fake.comments.push({ id: crypto.randomUUID(), request_id: request.id, author_id: owner, body: long.repeat(3), submission_id: null, created_at: new Date().toISOString() });
  fake.history.push({ request_id: request.id, actor_id: null, action: "request.status_changed", from: "new", to: "progress", created_at: new Date().toISOString() });
  fake.notifications.push({
    id: crypto.randomUUID(), recipient_id: viewer, kind: "request_status_changed", request_id: request.id,
    new_status: "progress", is_read: false, created_at: new Date().toISOString(),
  });
  return `/panel/talepler/${request.id}`;
}

const pagesOf: Record<Role | "anon", (fake: FakeSupabase, viewer: string) => string[]> = {
  anon: () => ["/", "/nasil-calisir", "/aydinlatma", "/giris?durum=giris-gerekli", "/kayit", "/kayit/onay", "/parolami-unuttum", "/parola-yenile?code=x", "/yok"],
  student: (fake, me) => ["/panel", "/panel/talepler", "/panel/talepler/yeni", "/panel/bildirimler", "/panel/profil", fill(fake, me, me)],
  staff: (fake, me) => ["/panel", "/panel/personel", "/panel/bildirimler", "/panel/profil", fill(fake, addPerson(fake, "student").id, me)],
  admin: (fake, me) => {
    const detail = fill(fake, addPerson(fake, "student").id, me);
    return ["/panel/personel", "/panel/yonetim/kullanicilar", `/panel/yonetim/kullanicilar/${addPerson(fake, "student").id}`, "/panel/yonetim/denetim", detail];
  },
};

for (const viewer of ["anon", "student", "staff", "admin"] as const) {
  test(`${viewer} sayfaları: 320 ve 1280 px, açık ve koyu tema, WCAG 2.2 AA, taşma yok`, async ({ app: { fake }, page, allowedErrors }) => {
    test.setTimeout(60_000);
    allowedErrors.push(/status of 404/); // "/yok"
    const person = addPerson(fake, viewer);
    if (viewer !== "anon") await signIn(page, person);
    for (const path of pagesOf[viewer](fake, person.id)) {
      await page.setViewportSize({ width: 320, height: 700 });
      await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      // İskeletler gidince denetlenir; yoksa asıl içerik sınanmamış olur.
      await expect(page.locator("main .animate-pulse")).toHaveCount(0);
      await expectFits(page, `${path} 320`);
      await expectAccessible(page, `${path} 320 açık`);
      await page.emulateMedia({ colorScheme: "dark" });
      await expectAccessible(page, `${path} 320 koyu`);
      await page.setViewportSize({ width: 1280, height: 800 });
      await expectFits(page, `${path} 1280`);
      await expectAccessible(page, `${path} 1280 koyu`);
    }
  });
}

test("tema seçimi sayfa yenilenince ve gezinince kalır", async ({ page }) => {
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const light = await background();
  await page.getByLabel("Tema").filter({ visible: true }).selectOption("Koyu");
  const dark = await background();
  expect(dark).not.toBe(light);
  await page.reload();
  expect(await background()).toBe(dark);
  await page.goto("/giris");
  expect(await background()).toBe(dark);
  await page.getByLabel("Tema").filter({ visible: true }).selectOption("Sistem");
  expect(await background()).toBe(light);
});

test("telefon menüsü klavyeyle: açılır, Esc ve sekmeyle kapanır, seçince sayfaya gider", async ({ page, signedInAs }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await signedInAs("student");
  const nav = page.getByRole("navigation", { name: "Panel menüsü" });
  const summary = nav.locator("summary");
  const profile = nav.getByRole("link", { name: "Profil" });
  await expect(summary).toContainText("Panel menüsü: Özet");
  await expect(profile).toBeHidden();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(profile).toBeVisible();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Escape");
  await expect(profile).toBeHidden();
  await expect(summary).toBeFocused();

  await page.keyboard.press("Enter");
  await profile.focus();
  await page.keyboard.press("Tab");
  await expect(profile).toBeHidden();

  await summary.focus();
  await page.keyboard.press("Enter");
  await profile.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/panel\/profil$/);
  await expect(summary).toContainText("Profil");
  await expect(profile).toBeHidden();
});

test("yalnızca klavyeyle: içeriğe geç bağlantısı, giriş ve görünür odak", async ({ app: { fake }, page }) => {
  const { email } = addPerson(fake, "student");
  await page.goto("/giris");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "İçeriğe geç" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByLabel("E-posta")).toBeFocused();
  const outline = await page.getByLabel("E-posta").evaluate((input) => {
    const { outlineStyle, outlineWidth } = getComputedStyle(input);
    return { outlineStyle, wide: parseFloat(outlineWidth) >= 2 };
  });
  expect(outline).toEqual({ outlineStyle: "solid", wide: true });
  await page.keyboard.type(email);
  await page.keyboard.press("Tab");
  await page.keyboard.type(password);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/panel$/);
});

test("onay penceresi: odak içeride kalır, Esc kapatır ve odak düğmeye döner", async ({ app: { fake }, page, signedInAs }) => {
  await signedInAs("staff");
  const request = addRequest(fake, addPerson(fake, "student").id);
  await page.goto(`/panel/talepler/${request.id}`);
  const open = page.getByRole("button", { name: "Talebi kapat" });
  await open.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Vazgeç" })).toBeFocused();
  await expectAccessible(page, "onay penceresi");
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(open).toBeFocused();
  expect(request.status).toBe("new");
});
