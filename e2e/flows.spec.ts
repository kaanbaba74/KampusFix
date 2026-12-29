import type { Page } from "@playwright/test";
import { picture } from "../tests/auth/photos";
import { addPerson, addRequest, expect, password, signIn, test } from "./app";

test("öğrenci: hatalı form, fotoğraflı talep, detay ve yorum", async ({ app: { fake }, page, signedInAs }) => {
  const person = await signedInAs("student");
  await page.getByRole("link", { name: "Yeni talep" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Yeni talep");

  await page.getByLabel("Başlık").fill("Kütüphane lambası yanmıyor");
  await page.getByRole("button", { name: "Talebi gönder" }).click();
  await expect(page.getByLabel("Kategori")).toBeFocused();
  await expect(page.getByLabel("Kategori")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("Başlık")).toHaveValue("Kütüphane lambası yanmıyor");
  expect(fake.requests.some(({ created_by }) => created_by === person.id)).toBe(false);

  await page.getByLabel("Kategori").selectOption("Elektrik");
  await page.getByLabel("Konum").fill("Kütüphane, 1. kat");
  await page.getByLabel("Açıklama").fill("Okuma salonundaki lamba iki gündür yanmıyor.");
  await page.getByLabel("Fotoğraf (isteğe bağlı)").setInputFiles({ name: "zararli.jpg", mimeType: "text/html", buffer: Buffer.from("<script>") });
  await expect(page.getByText("Yalnızca JPEG, PNG veya WebP")).toBeVisible();
  await page.getByLabel("Fotoğraf (isteğe bağlı)").setInputFiles({ name: "lamba.jpg", mimeType: "image/jpeg", buffer: await picture() });
  await page.getByRole("button", { name: "Talebi gönder" }).click();
  await expect(page.getByText("Talebin açıldı.")).toBeFocused();
  const saved = fake.requests.filter(({ created_by }) => created_by === person.id);
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ category: "electrical", status: "new", priority: "normal" });

  await page.getByRole("link", { name: "Kütüphane lambası yanmıyor" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kütüphane lambası yanmıyor");
  await expect(page.getByRole("heading", { name: "İşlemler" })).toHaveCount(0);
  await page.getByText("Fotoğraf", { exact: false }).first().click();
  const photo = page.getByRole("img", { name: /talebine eklenen fotoğraf/ });
  await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

  await page.getByLabel("Yorum yaz").fill("Bugün de yanmıyor.");
  await page.getByRole("button", { name: "Yorumu gönder" }).click();
  await expect(page.getByText("Yorumun eklendi.")).toBeFocused();
  await expect(page.getByRole("listitem").filter({ hasText: "Bugün de yanmıyor." })).toBeVisible();
  await expect(page.getByLabel("Yorum yaz")).toHaveValue("");
});

test("öğrenci: durum süzgeci, adını değiştirme", async ({ app: { fake }, page, signedInAs }) => {
  const person = await signedInAs("student");
  addRequest(fake, person.id, { title: "Yeni olan" });
  addRequest(fake, person.id, { title: "Çözülmüş olan", status: "resolved" });
  addRequest(fake, addPerson(fake, "student").id, { title: "Başkasının talebi" });
  await page.getByRole("navigation", { name: "Panel menüsü" }).getByRole("link", { name: "Taleplerim" }).click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Çözülmüş olan", "Yeni olan"]);
  await page.getByRole("navigation", { name: "Duruma göre süz" }).getByRole("link", { name: "Çözüldü" }).click();
  await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Çözülmüş olan"]);

  await page.goto("/panel/profil");
  await page.getByLabel("Ad soyad").fill("Ayşe Yılmaz");
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page.getByText("Profilin kaydedildi.")).toBeFocused();
  expect(fake.names.get(person.id)).toBe("Ayşe Yılmaz");
});

test("personel: süzme, atama, öncelik, durum, kapatma; öğrenciye bildirim gider", async ({ app: { fake }, page, signedInAs, otherDevice }) => {
  const student = addPerson(fake, "student");
  const staff = await signedInAs("staff", "Personel Kişi");
  const request = addRequest(fake, student.id, { title: "Akış talebi", category: "plumbing" });

  await page.getByRole("navigation", { name: "Panel menüsü" }).getByRole("link", { name: "Talepler" }).click();
  await page.getByLabel("Kategori").selectOption("Su tesisatı");
  await page.getByRole("button", { name: /süz/i }).click();
  await expect(page).toHaveURL(/kategori=plumbing/);
  await page.getByRole("link", { name: "Akış talebi" }).click();

  await page.getByLabel("Atanan").selectOption("Ben");
  await page.getByRole("button", { name: "Atamayı kaydet" }).click();
  await expect(page.getByText("Atama kaydedildi.")).toBeFocused();
  await page.getByLabel("Öncelik").selectOption("Yüksek");
  await page.getByRole("button", { name: "Önceliği kaydet" }).click();
  await expect(page.getByText("Öncelik kaydedildi.")).toBeFocused();
  await page.getByRole("button", { name: "İşleme al" }).click();
  await expect(page.getByText("Talebin durumu güncellendi.")).toBeFocused();
  expect(request).toMatchObject({ assigned_to: staff.id, priority: "high", status: "progress" });

  const close = page.getByRole("button", { name: "Talebi kapat" });
  await close.click();
  const dialog = page.getByRole("dialog", { name: "Talep kapatılsın mı?" });
  await dialog.getByRole("button", { name: "Vazgeç" }).click();
  await expect(dialog).toBeHidden();
  expect(request.status).toBe("progress");
  await close.click();
  await dialog.getByRole("button", { name: "Evet, kapat" }).click();
  await expect(page.getByText("Bu talep kapandığı için yeni yorum yazılamaz.")).toBeVisible();
  expect(request.status).toBe("closed");

  await signIn(otherDevice, student);
  await otherDevice.goto("/panel/bildirimler");
  const items = otherDevice.getByRole("list", { name: "Bildirimler" }).getByRole("listitem");
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText("Kapandı");
  await expect(otherDevice.getByText("Personel Kişi")).toHaveCount(0);
  await otherDevice.getByRole("button", { name: "Tümünü okundu say" }).click();
  await expect(otherDevice.getByText("Okunmadı")).toHaveCount(0);
  await items.first().getByRole("link", { name: "Talebi aç" }).click();
  await expect(otherDevice.getByRole("heading", { level: 1 })).toHaveText("Akış talebi");
});

test("personel: talep bu arada değiştiyse üzerine yazılmaz", async ({ app: { fake }, page, signedInAs }) => {
  await signedInAs("staff");
  const request = addRequest(fake, addPerson(fake, "student").id);
  await page.goto(`/panel/talepler/${request.id}`);
  await expect(page.getByRole("button", { name: "İşleme al" })).toBeVisible();
  request.status = "resolved";
  await page.getByRole("button", { name: "İşleme al" }).click();
  await expect(page.getByText("Sen bakarken talebi başka biri değiştirdi.")).toBeVisible();
  expect(request.status).toBe("resolved");
});

test("yönetici: yanlış parolayla rol değişmez, doğru parolayla değişir ve denetim kaydına düşer", async ({ app: { fake }, page, signedInAs }) => {
  const target = addPerson(fake, "student", "Ekin Aday");
  await signedInAs("admin", "Ada Yönetici");
  await page.getByRole("navigation", { name: "Panel menüsü" }).getByRole("link", { name: "Kullanıcılar" }).click();
  await page.getByRole("list", { name: "Kullanıcı listesi" }).getByRole("listitem").filter({ hasText: target.email }).getByRole("link").click();

  const change = async (typed: string) => {
    await page.getByRole("button", { name: "Personel yap" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByLabel("Kendi parolan")).toHaveValue("");
    await dialog.getByLabel("Kendi parolan").fill(typed);
    await dialog.getByRole("button", { name: "Evet, değiştir" }).click();
  };
  await change("yanlis-parola");
  await expect(page.getByText("Parolan yanlış. Rol değiştirilmedi.")).toBeFocused();
  expect(fake.roles.get(target.id)).toBe("student");
  await change(password);
  await expect(page.getByText("Rol değiştirildi.")).toBeFocused();
  expect(fake.roles.get(target.id)).toBe("staff");

  await page.getByRole("navigation", { name: "Panel menüsü" }).getByRole("link", { name: "Denetim kaydı" }).click();
  const entry = page.getByRole("list", { name: "Denetim kayıtları" }).getByRole("listitem").first();
  await expect(entry).toContainText("Ekin Aday");
  await expect(entry).toContainText("Ada Yönetici");
});

/** Ana sayfadaki formu doldurup girişe geçer. */
async function writeDraft(page: Page, title: string) {
  await page.goto("/");
  await page.getByLabel("Başlık").fill(title);
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page.getByLabel("Kategori")).toBeFocused();
  await expect(page.getByLabel("Başlık")).toHaveValue(title);
  await page.getByLabel("Kategori").selectOption("Elektrik");
  await page.getByLabel("Konum").fill("Kütüphane, 1. kat");
  await page.getByLabel("Açıklama").fill("Okuma salonundaki lamba yanmıyor.");
  await page.getByRole("button", { name: "Devam et" }).click();
  await expect(page).toHaveURL(/\/giris$/);
  await expect(page.getByText("Talebin hazır.")).toBeVisible();
}

async function enter(page: Page, email: string) {
  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Parola", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Giriş yap" }).click();
}

test("ziyaretçi: ana sayfada yazar, giriş yapar, dolu formu gönderir; taslak silinir", async ({ app: { fake }, page }) => {
  const person = addPerson(fake, "student");
  const mine = () => fake.requests.filter(({ created_by }) => created_by === person.id);
  const calls = fake.state.calls.length;
  await writeDraft(page, "Girişsiz yazılan talep");
  // Girişten önce hiçbir şey sunucuya veya veritabanına gitmez.
  expect(JSON.stringify(fake.state.calls.slice(calls))).not.toContain("Girişsiz");
  await page.getByRole("link", { name: "Kayıt ol" }).last().click();
  await expect(page.getByText("Yazdığın talep bu sekmede bekliyor.")).toBeVisible();
  await page.goBack();
  await enter(page, person.email);

  await expect(page).toHaveURL(/\/panel\/talepler\/yeni$/);
  await expect(page.getByText("Yazdıkların burada.")).toBeVisible();
  await expect(page.getByLabel("Kategori")).toHaveValue("electrical");
  await expect(page.getByLabel("Konum")).toHaveValue("Kütüphane, 1. kat");
  await page.reload();
  await expect(page.getByLabel("Başlık")).toHaveValue("Girişsiz yazılan talep");
  await expect(page.getByLabel("Açıklama")).toHaveValue("Okuma salonundaki lamba yanmıyor.");
  expect(mine()).toHaveLength(0);
  await page.getByRole("button", { name: "Talebi gönder" }).click();
  await expect(page.getByText("Talebin açıldı.")).toBeFocused();
  expect(mine()).toHaveLength(1);
  await page.goto("/panel/talepler/yeni");
  await expect(page.getByLabel("Başlık")).toHaveValue("");
});

test("ziyaretçi taslağı: personel panele gider, çıkış yapınca taslak silinir", async ({ app: { fake }, page }) => {
  await writeDraft(page, "Personelin yazdığı");
  await enter(page, addPerson(fake, "staff").email);
  await expect(page).toHaveURL(/\/panel$/);
  await page.getByRole("button", { name: "Çıkış yap" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/durum=cikis$/);
  await expect.poll(() => page.evaluate(() => sessionStorage.length)).toBe(0);
  await page.goto("/giris");
  await expect(page.getByText("Talebin hazır.")).toHaveCount(0);
});
