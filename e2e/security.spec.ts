import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fakeSecretKey } from "../tests/auth/fake-supabase";
import { picture } from "../tests/auth/photos";
import { addPerson, addRequest, appUrl, expect, password, signIn, test } from "./app";
import { callAction, cookiesOf, get, getWithHost, sessionOf } from "./http";

const newRequest = (extra: Record<string, string | File> = {}) => ({
  submissionId: crypto.randomUUID(), title: "Lamba yanmıyor", description: "Koridordaki lamba yanmıyor.",
  location: "A Blok 2. kat", category: "electrical", priority: "normal", ...extra,
});

test.describe("başlıklar", () => {
  test("her yanıt türünde sabit başlıklar ve sıkı CSP var, sunucu adı yok", async ({ app: { fake } }) => {
    const cookie = await sessionOf(addPerson(fake, "student"));
    const responses = await Promise.all([
      get("/"), get("/yok"), get("/panel"), get("/panel", cookie), get("/panel/bildirimler/sayi", cookie), get("/saglik"),
      get("/theme-init.js"), callAction("signIn", { email: "" }, { path: "/giris" }),
    ]);
    for (const { headers, url, status } of responses) {
      const name = `${url} ${status}`;
      expect(headers.get("x-content-type-options"), name).toBe("nosniff");
      expect(headers.get("x-frame-options"), name).toBe("DENY");
      expect(headers.get("referrer-policy"), name).toBe("strict-origin-when-cross-origin");
      expect(headers.get("permissions-policy"), name).toContain("camera=()");
      expect(headers.get("cross-origin-opener-policy"), name).toBe("same-origin");
      expect(headers.get("cross-origin-resource-policy"), name).toBe("same-origin");
      expect(headers.get("x-powered-by"), name).toBeNull();
      expect(headers.get("strict-transport-security"), name).toBeNull();
      // Yönlendirme gövdesizdir; CSP belge ve dosyalarda gerekir.
      if (status !== 307) {
        const csp = headers.get("content-security-policy");
        expect(csp, name).toMatch(/script-src 'self' 'nonce-[\w+/=]+';/);
        expect(csp, name).toMatch(/frame-ancestors 'none'/);
        expect(csp, name).not.toMatch(/unsafe|\*|data:|blob:/);
      }
    }
  });

  test("nonce her yanıtta değişir ve bütün betikler onu taşır", async () => {
    const seen = new Set<string>();
    for (let i = 0; i < 3; i++) {
      const response = await get("/giris");
      const nonce = /'nonce-([^']+)'/.exec(response.headers.get("content-security-policy")!)![1];
      seen.add(nonce);
      const inline = [...(await response.text()).matchAll(/<script(?![^>]*\ssrc=)([^>]*)>/g)].map(([, attributes]) => attributes);
      expect(inline.length).toBeGreaterThan(0);
      for (const attributes of inline) expect(attributes).toContain(`nonce="${nonce}"`);
    }
    expect(seen.size).toBe(3);
  });

  test("HSTS yalnızca HTTPS'te; HTTP isteği aynı sitenin HTTPS adresine gider", async () => {
    const secure = await getWithHost("/", { host: "kampus.example", "x-forwarded-proto": "https" });
    expect(secure.headers["strict-transport-security"]).toBe("max-age=31536000");
    const plain = await getWithHost("/giris?durum=cikis", { host: "kampus.example", "x-forwarded-proto": "http" });
    expect(plain).toMatchObject({ status: 308, headers: { location: "https://kampus.example/giris?durum=cikis" } });
  });
});

test.describe("oturum çerezi", () => {
  test("HttpOnly, Secure, SameSite=Lax ve 7 günlük; çıkışta sunucuda da ölür", async ({ app: { fake } }) => {
    const { email } = addPerson(fake, "student");
    const response = await callAction("signIn", { email, password }, { path: "/giris" });
    const lines = response.headers.getSetCookie();
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) for (const part of ["HttpOnly", "Secure", "SameSite=lax", "Path=/", "Max-Age=604800"]) expect(line).toContain(part);

    const stolen = cookiesOf(response);
    expect((await get("/panel", stolen)).status).toBe(200);
    await callAction("signOut", {}, { cookie: stolen });
    expect((await get("/panel", stolen)).headers.get("location")).toBe("/giris?durum=giris-gerekli");
  });

  test("sayfadaki betik çerezi okuyamaz", async ({ page, signedInAs }) => {
    await signedInAs("student");
    expect(await page.evaluate(() => document.cookie)).toBe("");
  });

  test("içeriği değiştirilmiş veya uydurma oturum kabul edilmez", async ({ app: { fake } }) => {
    const [student, admin] = [addPerson(fake, "student"), addPerson(fake, "admin")];
    const [name, value] = (await sessionOf(student)).split("=base64-");
    const session = JSON.parse(Buffer.from(value, "base64url").toString());
    const [header, payload, signature] = session.access_token.split(".");
    const claims = { ...JSON.parse(Buffer.from(payload, "base64url").toString()), sub: admin.id, session_id: crypto.randomUUID() };
    const encode = (data: unknown) => Buffer.from(JSON.stringify(data)).toString("base64url");
    const withToken = (access_token: string) => `${name}=base64-${encode({ ...session, access_token, refresh_token: "yok" })}`;
    const forged = [
      withToken(`${header}.${encode(claims)}.${signature}`),
      withToken(`${encode({ alg: "none", typ: "JWT" })}.${encode(claims)}.`),
      `${name}=bozuk`,
    ];
    for (const cookie of forged) expect((await get("/panel/yonetim/kullanicilar", cookie)).status).toBe(307);
  });
});

test("başka sitenin gönderdiği form işlenmez", async ({ app: { fake } }) => {
  const student = addPerson(fake, "student");
  const cookie = await sessionOf(student);
  for (const origin of ["https://evil.example", "null", `${appUrl()}.evil.example`]) {
    const write = await callAction("updateProfile", { fullName: "Saldırgan" }, { cookie, headers: { origin } });
    expect(write.status, origin).toBe(500);
    // Kurban, saldırganın hesabına da sokulamaz.
    const login = await callAction("signIn", { email: student.email, password }, { path: "/giris", headers: { origin } });
    expect(login.headers.getSetCookie(), origin).toEqual([]);
  }
  expect(fake.names.get(student.id)).toBe(student.name);
});

test("açık yönlendirme yok", async ({ app: { fake } }) => {
  const evil = "https://evil.example";
  const { email, id } = addPerson(fake, "student");
  const query = ["next", "redirect", "returnTo", "callbackUrl", "url", "durum"].map((name) => `${name}=${encodeURIComponent(evil)}`).join("&");
  const login = await callAction("signIn", { email, password, next: evil, redirectTo: evil }, { path: `/giris?${query}` });
  expect(login.headers.get("x-action-redirect")).toMatch(/^\/panel;/);
  const cookie = cookiesOf(login);

  const addresses = [`/giris?${query}`, `/panel?${query}`, `/parola-yenile?${query}`, "//evil.example/%2e%2e", "/\\evil.example", "/%5Cevil.example", "/%2F%2Fevil.example"];
  for (const path of addresses) {
    for (const session of ["", cookie]) {
      const location = (await get(path, session)).headers.get("location");
      if (location) expect(new URL(location, appUrl()).origin, path).toBe(appUrl());
    }
  }

  const request = addRequest(fake, id);
  const notificationId = crypto.randomUUID();
  fake.notifications.push({
    id: notificationId, recipient_id: id, kind: "request_status_changed", request_id: request.id,
    new_status: "progress", is_read: false, created_at: new Date().toISOString(),
  });
  const refused = await callAction("openNotification", { notificationId, href: evil }, { cookie, path: "/panel/bildirimler" });
  expect(refused.headers.get("x-action-redirect")).toBeNull();
  const opened = await callAction("openNotification", { notificationId }, { cookie, path: "/panel/bildirimler" });
  expect(opened.headers.get("x-action-redirect")).toContain(`/panel/talepler/${request.id};`);
});

test.describe("XSS", () => {
  const attack = `<img src=x onerror="window.saldiri=1"><script>window.saldiri=1</script>"'><svg onload=window.saldiri=1>`;

  test("talep, yorum ve addaki HTML hiçbir ekranda çalışmaz, metin olarak görünür", async ({ app: { fake }, page }) => {
    const owner = addPerson(fake, "student", attack.slice(0, 90));
    const admin = addPerson(fake, "admin");
    const request = addRequest(fake, owner.id, { title: attack, description: attack, location: attack });
    fake.comments.push({ id: crypto.randomUUID(), request_id: request.id, author_id: owner.id, body: attack, submission_id: null, created_at: new Date().toISOString() });
    fake.notifications.push({
      id: crypto.randomUUID(), recipient_id: admin.id, kind: "request_assigned", request_id: request.id,
      new_status: null, is_read: false, created_at: new Date().toISOString(),
    });
    await signIn(page, admin);
    const paths = [`/panel/talepler/${request.id}`, "/panel/personel", "/panel/bildirimler", "/panel/yonetim/kullanicilar", `/panel/yonetim/kullanicilar/${owner.id}`];
    for (const path of paths) {
      await page.goto(path);
      await expect(page.getByText("window.saldiri").first(), path).toBeVisible();
      expect(await page.evaluate(() => "saldiri" in window), path).toBe(false);
      await expect(page.locator("main img[src=x], main svg[onload], main script"), path).toHaveCount(0);
    }
  });

  test("adresteki metin sayfaya HTML olarak yazılmaz", async ({ page, signedInAs }) => {
    await signedInAs("admin");
    const text = encodeURIComponent(attack);
    const paths = [
      `/panel/personel?durum=${text}&atanan=${text}&sayfa=${text}`, `/panel/yonetim/denetim?islem=${text}&kisi=${text}&ilk=${text}`,
      `/panel/yonetim/kullanicilar?rol=${text}`, `/parola-yenile?code=${text}`, `/kayit/onay?code=${text}&error_description=${text}`,
    ];
    for (const path of paths) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(await page.evaluate(() => "saldiri" in window), path).toBe(false);
      await expect(page.locator("img[src=x], svg[onload]")).toHaveCount(0);
    }
  });

  test("bir açık bulunsa bile CSP satır içi betiği ve dış bağlantıyı durdurur", async ({ page, allowedErrors }) => {
    allowedErrors.push(/Content Security Policy/i);
    await page.goto("/giris");
    // page.evaluate CSP'den muaf çalışır; sınanan, sayfaya eklenen içeriktir.
    const result = await page.evaluate(async () => {
      const blocked: string[] = [];
      document.addEventListener("securitypolicyviolation", (event) => blocked.push(event.effectiveDirective));
      const script = document.createElement("script");
      script.textContent = "window.saldiri = 1";
      document.body.append(script);
      const holder = document.createElement("div");
      holder.innerHTML = '<img src="https://evil.example/x.png" onerror="window.saldiri=1"><iframe src="https://evil.example"></iframe>';
      document.body.append(holder);
      const sent = await fetch("https://evil.example/").then(() => true, () => false);
      await new Promise((resolve) => setTimeout(resolve, 200));
      return { ran: "saldiri" in window, sent, blocked: [...new Set(blocked)].sort() };
    });
    expect(result.ran).toBe(false);
    expect(result.sent).toBe(false);
    expect(result.blocked).toEqual(expect.arrayContaining(["connect-src", "frame-src", "img-src", "script-src-elem"]));
  });
});

test("dosya yükleme: tarayıcı atlansa da zararlı dosya, büyük dosya ve metin yazılmaz", async ({ app: { fake } }) => {
  const cookie = await sessionOf(addPerson(fake, "student"));
  const upload = (photo: string | File) => callAction("createRequest", newRequest({ photo }), { cookie, path: "/panel/talepler/yeni" });
  const file = (content: string | Uint8Array<ArrayBuffer>, name: string, type: string) => new File([content], name, { type });
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>';
  const before = [fake.requests.length, fake.photos.length, fake.files.size];
  const bad: [string, string | File][] = [
    ["exe, jpg adıyla", file("MZ\x90\x00", "foto.jpg", "image/jpeg")],
    ["svg", file(svg, "foto.svg", "image/svg+xml")],
    ["svg, png adıyla", file(svg, "foto.png", "image/png")],
    ["html", file("<script>alert(1)</script>", "foto.html", "text/html")],
    ["yalnızca imzası doğru", file(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]), "foto.jpg", "image/jpeg")],
    ["3 MB'tan büyük", file(new Uint8Array(3 * 1024 * 1024 + 1), "foto.jpg", "image/jpeg")],
    ["sunucu sınırından büyük", file(new Uint8Array(4 * 1024 * 1024), "foto.jpg", "image/jpeg")],
    ["dosya yerine adres", "https://evil.example/a.jpg"],
  ];
  for (const [name, photo] of bad) {
    await (await upload(photo)).text();
    expect([fake.requests.length, fake.photos.length, fake.files.size], name).toEqual(before);
  }
  await (await upload(file(new Uint8Array(await picture()), "../../../etc/passwd.jpg", "image/jpeg"))).text();
  expect(fake.requests.length).toBe(before[0] + 1);
  expect([...fake.files.keys()].at(-1)).toMatch(/^[0-9a-f-]{36}\.webp$/);
});

test("istek sınırı: on birinci girişte doğru parola da beklemeye alınır, başka kişi etkilenmez", async ({ app: { fake } }) => {
  const [victim, other] = [addPerson(fake, "student"), addPerson(fake, "student")];
  const attempt = (typed: string) => callAction("signIn", { email: victim.email, password: typed }, { path: "/giris" });
  for (let i = 0; i < 10; i++) expect(await (await attempt("yanlis-parola")).text()).toContain("E-posta veya parola hatalı");
  const locked = await attempt(password);
  expect(await locked.text()).toContain("Çok fazla deneme yapıldı");
  expect(locked.headers.getSetCookie()).toEqual([]);
  await sessionOf(other);
});

test("hata yanıtı ve hata ekranı teknik ayrıntı göstermez", async ({ app: { fake }, page, signedInAs, allowedErrors }) => {
  allowedErrors.push(/status of 500|Minified React error|Server Components render/);
  const leak = /XX000|42501|sahte|rest\/v1|supabase|node_modules|at async|\.ts:\d|select |select=/i;
  const person = await signedInAs("student");
  const request = addRequest(fake, person.id);
  fake.state.failNext = { path: "/rest/v1/requests", status: 500, code: "XX000" };
  await page.goto(`/panel/talepler/${request.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Bir şeyler ters gitti");
  expect(await page.locator("body").innerText()).not.toMatch(leak);

  const cookie = await sessionOf(person);
  fake.state.failNext = { path: "/rest/v1/requests", status: 500, code: "XX000" };
  const response = await get(`/panel/talepler/${request.id}`, cookie);
  expect(response.status).toBe(500);
  // CSP başlığı değil gövde aranır; fotoğraf adresi yalnızca başlıktadır.
  expect(await response.text()).not.toMatch(leak);
});

test("görsel dönüştürme ucu kapalı", async () => {
  for (const url of ["/theme-init.js", "/panel", "/saglik", "https://evil.example/a.png"]) {
    expect((await get(`/_next/image?url=${encodeURIComponent(url)}&w=640&q=75`)).status).toBe(404);
  }
});

test("tarayıcıya giden dosyalarda sunucu anahtarı, sunucu kodu ve kaynak haritası yok", () => {
  const root = join(".next", "static");
  const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((name) => /\.\w+$/.test(name));
  expect(files.filter((name) => name.endsWith(".js")).length).toBeGreaterThan(5);
  expect(files.filter((name) => name.endsWith(".map"))).toEqual([]);
  const secret = new RegExp(`${fakeSecretKey}|service_role|SUPABASE_SERVICE_ROLE_KEY|UPSTASH_REDIS|change_user_role`);
  expect(files.filter((name) => secret.test(readFileSync(join(root, name), "utf8")))).toEqual([]);
});

test("sunucu kaydına e-posta, ad, parola, token ve talep metni düşmez", async ({ app: { fake, log } }) => {
  const person = addPerson(fake, "student", "Kayıtta Görünmez");
  const cookie = await sessionOf(person);
  const request = addRequest(fake, person.id, { title: "Kayıtta görünmeyen başlık" });
  // Hata üreten istekler de sınanır: ayrıntı en çok orada sızar.
  for (const path of ["/rest/v1/requests", "/user", "/rest/v1/profiles"]) {
    fake.state.failNext = { path, status: 500, code: "XX000" };
    await (await get(`/panel/talepler/${request.id}`, cookie)).text();
  }
  fake.state.failNext = null;
  await callAction("signIn", { email: person.email, password: "yanlis-parola" }, { path: "/giris" });
  const text = log();
  expect(text).toContain('"event":"request.failed"');
  expect(text).not.toMatch(/@example\.test|Kayıtta (Görünmez|görünmeyen)|yanlis-parola|eyJ[\w-]{10}|base64-/);
  for (const secret of [password, fakeSecretKey, request.id, person.id]) expect(text).not.toContain(secret);
});
