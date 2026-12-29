// Canlı adresi oturum açmadan ve veri yazmadan sınayan denetimler. Komut: scripts/smoke.mjs, testi: e2e/smoke.spec.ts

/** Her denetim [ad, geçti mi] olarak döner. extraHeaders yalnızca yerel testte HTTPS'i taklit etmek içindir. */
export async function checkSite(base, extraHeaders = {}) {
  const results = [];
  const check = (name, passed) => results.push([name, Boolean(passed)]);
  const get = (path, headers = {}, origin = base) =>
    fetch(new URL(path, origin), { redirect: "manual", headers: { ...extraHeaders, ...headers }, signal: AbortSignal.timeout(20_000) });
  const locationOf = (response) => new URL(response.headers.get("location") ?? "/yok", base);

  const home = await get("/");
  const html = await home.text();
  check("ana sayfa açılıyor ve KampüsFix'e ait", home.status === 200 && html.includes("KampüsFix"));
  const fixed = {
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "strict-origin-when-cross-origin",
    "cross-origin-opener-policy": "same-origin",
    "cross-origin-resource-policy": "same-origin",
  };
  for (const [name, value] of Object.entries(fixed)) check(`başlık: ${name}`, home.headers.get(name) === value);
  check("başlık: permissions-policy", home.headers.get("permissions-policy")?.includes("camera=()"));
  check("başlık: HSTS en az bir yıl", Number(/max-age=(\d+)/.exec(home.headers.get("strict-transport-security") ?? "")?.[1]) >= 31_536_000);
  check("x-powered-by yok", !home.headers.has("x-powered-by"));

  const csp = home.headers.get("content-security-policy") ?? "";
  const nonce = /script-src 'self' 'nonce-([^']+)';/.exec(csp)?.[1];
  check("CSP: yalnızca nonce'lu betik, unsafe veya joker yok", nonce && !/unsafe|\*|data:|blob:/.test(csp));
  check("CSP: çerçeveye alınamaz", csp.includes("frame-ancestors 'none'"));
  const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)([^>]*)>/g)].map(([, attributes]) => attributes);
  check("satır içi betiklerin hepsi nonce taşıyor", inline.length > 0 && inline.every((attributes) => attributes.includes(`nonce="${nonce}"`)));
  const again = (await get("/")).headers.get("content-security-policy");
  check("nonce her yanıtta değişiyor", again && again !== csp);

  const health = await get("/saglik");
  check("/saglik 200 ve calisiyor (veritabanı bağlı)", health.status === 200 && (await health.json().catch(() => ({}))).durum === "calisiyor");

  for (const path of ["/panel", "/panel/talepler", "/panel/personel", "/panel/yonetim/kullanicilar", "/panel/yonetim/denetim"]) {
    const response = await get(path);
    check(`${path} oturumsuz girişe yönleniyor`, response.status === 307 && locationOf(response).pathname === "/giris");
  }
  const fake = await get("/panel", { cookie: "sb-yok-auth-token=base64-eyJ1eWR1cm1hIjoxfQ" });
  check("uydurma çerez paneli açmıyor", fake.status === 307 && locationOf(fake).pathname === "/giris");
  for (const authorization of [undefined, "Bearer yanlis"]) {
    const response = await get("/bakim", authorization ? { authorization } : {});
    check(`/bakim ${authorization ? "yanlış parolayla" : "parolasız"} kapalı`, response.status === 401);
  }
  for (const path of ["/giris", "/kayit", "/parolami-unuttum"]) check(`${path} açılıyor`, (await get(path)).status === 200);
  const privacy = await get("/aydinlatma");
  check("aydınlatma metninde başvuru adresi var", privacy.status === 200 && (await privacy.text()).includes('href="mailto:'));
  check("site simgesi var", (await get("/icon.svg")).status === 200);
  // Vercel kapalı görsel küçültmeyi 400, Next.js sunucusu 404 ile reddeder; ikisinde de görsel üretilmez.
  check("/_next/image kapalı", [400, 404].includes((await get("/_next/image?url=%2Ficon.svg&w=64&q=75")).status));
  for (const path of ["/.env", "/.env.local", "/.git/config"]) check(`${path} yayında değil`, (await get(path)).status === 404);

  if (base.startsWith("https://")) {
    const plain = await get("/giris", {}, base.replace("https://", "http://"));
    check("HTTP isteği HTTPS'e yönleniyor", [301, 307, 308].includes(plain.status) && plain.headers.get("location")?.startsWith("https://"));
  }
  return results;
}
