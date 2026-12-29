import { addPerson, expect, password, signIn, test } from "./app";

test("kayıt, e-posta onayı, ilk giriş ve çıkış", async ({ app: { fake }, page }) => {
  const email = `yeni-${crypto.randomUUID().slice(0, 8)}@example.test`;
  await page.goto("/");
  await page.getByRole("banner").getByRole("link", { name: "Kayıt ol" }).click();
  // Aydınlatma metni kayıttan önce okunabilir; veri sorumlusu ve başvuru adresi görünür.
  await page.getByRole("main").getByRole("link", { name: "aydınlatma metninde" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aydınlatma metni");
  await expect(page.getByRole("main").getByRole("link", { name: "iletisim@example.test" })).toHaveAttribute("href", "mailto:iletisim@example.test");
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Kayıt ol");

  await page.getByLabel("E-posta").fill(email);
  await page.getByLabel("Parola").fill("kisa");
  await page.getByRole("button", { name: "Kayıt ol" }).click();
  await expect(page.getByText("Parola en az 10 karakter olmalı.")).toBeVisible();
  await expect(page.getByLabel("Parola")).toBeFocused();
  await expect(page.getByLabel("E-posta")).toHaveValue(email);

  await page.getByLabel("Parola").fill(password);
  await page.getByRole("button", { name: "Kayıt ol" }).click();
  await expect(page.getByText("İsteğini aldık.")).toBeFocused();

  // Onaylamadan giriş, yanlış parolayla aynı yanıtı alır.
  const typeAndSend = async () => {
    await page.goto("/giris");
    await page.getByLabel("E-posta").fill(email);
    await page.getByLabel("Parola").fill(password);
    await page.getByRole("button", { name: "Giriş yap" }).click();
  };
  await typeAndSend();
  await expect(page.getByText("E-posta veya parola hatalı.")).toBeFocused();

  await page.goto(fake.state.mails.findLast((mail) => mail.email === email)!.link);
  await expect(page.getByText("E-posta adresin onaylandı.")).toBeVisible();
  // Profili gerçekte veritabanı trigger'ı açar (tests/db/signup-profile.test.ts).
  fake.roles.set(fake.users.get(email)!.id, "student");
  await typeAndSend();
  await expect(page).toHaveURL(/\/panel$/);

  await page.getByRole("button", { name: "Çıkış yap" }).click();
  await expect(page.getByText("Çıkış yaptın.")).toBeVisible();
  await page.goBack();
  await page.goto("/panel");
  await expect(page).toHaveURL(/durum=giris-gerekli$/);
});

test("parola sıfırlama: eski oturum ve eski parola geçersiz olur, bağlantı ikinci kez çalışmaz", async ({ app: { fake }, page, otherDevice }) => {
  const person = addPerson(fake, "student");
  await signIn(otherDevice, person);

  await page.goto("/giris");
  await page.getByRole("link", { name: "Parolamı unuttum" }).click();
  // Giriş sayfasında da aynı adlı alan var; yeni sayfa beklenir.
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Parolamı unuttum");
  await page.getByLabel("E-posta").fill(person.email);
  await page.getByRole("main").getByRole("button").click();
  await expect(page.getByText("İsteğini aldık.")).toBeVisible();

  const { link } = fake.state.mails.findLast((mail) => mail.email === person.email)!;
  await page.goto(link);
  const resetUrl = page.url();
  await page.getByLabel("Yeni parola").fill("yepyeni-bir-parola");
  await page.getByRole("button", { name: "Parolayı kaydet" }).click();
  await expect(page.getByText("Parolan değişti")).toBeVisible();

  await otherDevice.goto("/panel");
  await expect(otherDevice).toHaveURL(/durum=giris-gerekli$/);

  await page.goto(resetUrl);
  await page.getByLabel("Yeni parola").fill("ucuncu-bir-parola");
  await page.getByRole("button", { name: "Parolayı kaydet" }).click();
  await expect(page.getByText("Bağlantı geçersiz")).toBeVisible();
  expect(fake.users.get(person.email)!.password).toBe("yepyeni-bir-parola");
});

test("oturum süresi form doldururken biterse girişe döner, hiçbir şey yazılmaz", async ({ app: { fake }, page, signedInAs }) => {
  const person = await signedInAs("student");
  await page.goto("/panel/profil");
  await page.getByLabel("Ad soyad").fill("Yazılmayan Ad");
  fake.endAllSessions();
  await page.getByRole("button", { name: "Kaydet" }).click();
  await expect(page).toHaveURL(/\/giris\?durum=giris-gerekli$/);
  expect(fake.names.get(person.id)).toBe(person.name);
});
