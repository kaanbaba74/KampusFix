import { addPerson, addRequest, expect, password, signIn, test } from "./app";
import { actionNames, callAction, get, routePaths, sessionOf } from "./http";

// Yetki matrisi: gerçek sunucuya karşı rol x sayfa ve rol x işlem. Listeler derlemeden okunur;
// matrise yazılmayan yeni bir sayfa veya işlem testi düşürür.
const viewers = ["anon", "student", "staff", "admin", "bilinmeyen"] as const;
type Viewer = (typeof viewers)[number];

const signInPage = "/giris?durum=giris-gerekli";
/** 200 | 404 | yönlendirilen adres; sıra `viewers` ile aynı */
type Row = [anon: number | string, student: number | string, staff: number | string, admin: number | string, unknown: number | string];
const open: Row = [200, 200, 200, 200, 200];
const everyone: Row = [signInPage, 200, 200, 200, 404];
const team: Row = [signInPage, 404, 200, 200, 404];
const adminOnly: Row = [signInPage, 404, 404, 200, 404];
// loading.tsx içeren iki sayfada kod yanıt başlarken 200 olarak gider; içerik yine "Sayfa bulunamadı"dır (aşağıda tarayıcıyla sınanır).
const studentOnly: Row = [signInPage, 200, 200, 200, 404];

const pages: Record<string, Row> = {
  "/": open,
  "/giris": [200, "/panel", "/panel", "/panel", "/panel"],
  // Hiçbir oturum açamaz; yalnızca bakım parolası açar.
  "/bakim": [401, 401, 401, 401, 401],
  "/aydinlatma": open,
  "/icon.svg": open,
  "/kayit": open,
  "/nasil-calisir": open,
  "/kayit/onay": open,
  "/parola-yenile": open,
  "/parolami-unuttum": open,
  "/saglik": open,
  "/panel": everyone,
  "/panel/bildirimler": everyone,
  "/panel/bildirimler/sayi": everyone,
  "/panel/profil": everyone,
  "/panel/talepler": studentOnly,
  "/panel/talepler/yeni": studentOnly,
  "/panel/talepler/[id]": team,
  "/panel/talepler/[id]/foto": [signInPage, 404, "imza", "imza", 404],
  "/panel/personel": team,
  "/panel/yonetim/denetim": adminOnly,
  "/panel/yonetim/kullanicilar": adminOnly,
  "/panel/yonetim/kullanicilar/[id]": adminOnly,
};

test("matris derlemedeki her sayfayı ve her işlemi içerir", () => {
  expect(Object.keys(pages).sort()).toEqual(routePaths());
  expect(Object.keys(actions).sort()).toEqual(actionNames());
});

test("rol x sayfa: başkasının talebi ve yetkisiz adres 404, oturumsuz istek girişe", async ({ app: { fake } }) => {
  const owner = addPerson(fake, "student", "Gizli Sahip");
  const photo_id = crypto.randomUUID();
  fake.files.set(`${photo_id}.webp`, Buffer.from("görüntü"));
  const request = addRequest(fake, owner.id, { title: "GizliBaslik", photo_id });

  for (const [index, viewer] of viewers.entries()) {
    const cookie = viewer === "anon" ? "" : await sessionOf(addPerson(fake, viewer));
    for (const [route, row] of Object.entries(pages)) {
      const path = route.replace("[id]", route.includes("yonetim") ? owner.id : request.id);
      const expected = row[index];
      const name = `${viewer} ${path}`;
      const response = await get(path, cookie);
      const location = response.headers.get("location");
      if (typeof expected === "number") expect(response.status, name).toBe(expected);
      else if (expected === "imza") expect(location, name).toContain("/storage/v1/object/sign/request-photos/");
      else expect(location, name).toBe(expected);

      if (route === "/" || !route.startsWith("/panel") || viewer === "staff" || viewer === "admin") continue;
      // Sayfa geçişinde istenen veri de (RSC) başkasının bilgisini taşımaz.
      const data = await fetch(response.url, { headers: { cookie, RSC: "1" } });
      for (const body of [await response.text(), await data.text()]) expect(body, name).not.toMatch(/GizliBaslik|Gizli Sahip/);
    }
  }
});

test("sahibi kendi talebini ve fotoğrafını açar; olmayan ve bozuk kimlik 404", async ({ app: { fake } }) => {
  const owner = addPerson(fake, "student");
  const photo_id = crypto.randomUUID();
  fake.files.set(`${photo_id}.webp`, Buffer.from("görüntü"));
  const request = addRequest(fake, owner.id, { photo_id });
  const cookie = await sessionOf(owner);
  expect((await get(`/panel/talepler/${request.id}`, cookie)).status).toBe(200);
  expect((await get(`/panel/talepler/${request.id}/foto`, cookie)).status).toBe(302);
  for (const id of [crypto.randomUUID(), "1", "undefined", "%00", `${request.id}'--`]) {
    expect((await get(`/panel/talepler/${id}`, cookie)).status, id).toBe(404);
    expect((await get(`/panel/talepler/${id}/foto`, cookie)).status, id).toBe(404);
  }
});

for (const role of ["staff", "admin"] as const) {
  test(`öğrenci sayfaları ${role} rolüne "bulunamadı" görünür`, async ({ page, signedInAs }) => {
    await signedInAs(role);
    for (const path of ["/panel/talepler", "/panel/talepler/yeni"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sayfa bulunamadı");
      await expect(page.getByLabel("Başlık")).toHaveCount(0);
    }
  });
}

type Target = { requestId: string; version: string; staffId: string; studentId: string; notificationId: string };
type ActionRow = { allowed: Viewer[]; fields: (target: Target) => Record<string, string> };
const signedIn: Viewer[] = ["student", "staff", "admin"];
const publicAction: ActionRow = { allowed: [...viewers], fields: () => ({}) };

const actions: Record<string, ActionRow> = {
  // Oturum gerektirmeyen işlemler e2e/auth.spec.ts ve tests/auth içinde sınanır.
  signIn: publicAction,
  signUp: publicAction,
  signOut: publicAction,
  requestPasswordReset: publicAction,
  resetPassword: publicAction,
  updateProfile: { allowed: signedIn, fields: () => ({ fullName: "Yeni Ad" }) },
  createRequest: {
    allowed: ["student"],
    fields: () => ({
      submissionId: crypto.randomUUID(), title: "Lamba yanmıyor", description: "Koridordaki lamba yanmıyor.",
      location: "A Blok 2. kat", category: "electrical", priority: "normal",
    }),
  },
  // Talep başka bir öğrencinindir: öğrenci buraya yazamaz.
  addComment: {
    allowed: ["staff", "admin"],
    fields: ({ requestId }) => ({ requestId, submissionId: crypto.randomUUID(), body: "Bakıyoruz." }),
  },
  changeStatus: { allowed: ["staff", "admin"], fields: ({ requestId }) => ({ requestId, from: "new", to: "progress" }) },
  changePriority: { allowed: ["staff", "admin"], fields: ({ requestId }) => ({ requestId, from: "normal", to: "high" }) },
  changeAssignee: {
    allowed: ["staff", "admin"],
    fields: ({ requestId, version, staffId }) => ({ requestId, version, from: "", to: staffId }),
  },
  changeRole: { allowed: ["admin"], fields: ({ studentId }) => ({ userId: studentId, from: "student", to: "staff", password }) },
  // Bildirim başkasınındır: hiçbir rol değiştiremez.
  markNotificationRead: { allowed: [], fields: ({ notificationId }) => ({ notificationId }) },
  openNotification: { allowed: [], fields: ({ notificationId }) => ({ notificationId }) },
  markAllNotificationsRead: { allowed: [], fields: () => ({ upTo: new Date().toISOString() }) },
};

for (const [name, { allowed, fields }] of Object.entries(actions)) {
  if (actions[name] === publicAction) continue;
  test(`doğrudan çağrı, ${name}: yalnızca ${allowed.join(", ") || "sahibi"} değiştirebilir`, async ({ app: { fake } }) => {
    // Oturum açmak da veri yazar; yalnızca uygulama verisi karşılaştırılır.
    const data = () => JSON.stringify([fake.requests, fake.comments, fake.history, fake.notifications, [...fake.roles], [...fake.names]]);
    for (const viewer of viewers) {
      const owner = addPerson(fake, "student");
      const helper = addPerson(fake, "staff");
      const request = addRequest(fake, owner.id);
      const notificationId = crypto.randomUUID();
      fake.notifications.push({
        id: notificationId, recipient_id: owner.id, kind: "request_status_changed", request_id: request.id,
        new_status: "progress", is_read: false, created_at: "2026-10-01T00:00:00Z",
      });
      const target = { requestId: request.id, version: request.updated_at, staffId: helper.id, studentId: owner.id, notificationId };
      const cookie = viewer === "anon" ? "" : await sessionOf(addPerson(fake, viewer));
      // "/" sayfasında bu formların hiçbiri yoktur; işlem yine de kimliğiyle çağrılabilir.
      for (const path of ["/", `/panel/talepler/${request.id}`]) {
        const before = data();
        await (await callAction(name, fields(target), { cookie, path })).text();
        const changed = data() !== before;
        if (path === "/") expect(changed, `${viewer} ${path}`).toBe(allowed.includes(viewer));
        else if (!allowed.includes(viewer)) expect(changed, `${viewer} ${path}`).toBe(false);
      }
    }
  });
}

test("alınan rol ve kapatılan oturum açık sayfada hemen geçersiz olur", async ({ app: { fake }, page }) => {
  const staff = addPerson(fake, "staff");
  await signIn(page, staff);
  await page.goto("/panel/personel");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Talepler");
  const cookie = await sessionOf(staff);
  fake.roles.set(staff.id, "student");
  expect((await get("/panel/personel", cookie)).status).toBe(404);
  fake.endAllSessions();
  await page.goto("/panel/profil");
  await expect(page).toHaveURL(/\/giris\?durum=giris-gerekli$/);
});
