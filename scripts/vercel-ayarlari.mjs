// Vercel'e yapıştırılacak ayarları hazırlar ve panoya koyar: node scripts/vercel-ayarlari.mjs https://site-adresi [env dosyası]
// Değerler ekrana, dosyaya veya internete yazılmaz; ekranda yalnızca ayar adları görünür.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { Writable } from "node:stream";
import { parseEnv } from "node:util";

const fromFile = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"];

function stop(message) {
  console.error(message);
  process.exit(1);
}

const [siteUrl = "", envFile = ".env.local"] = process.argv.slice(2).filter((value) => value !== "--deneme");
const isTrial = process.argv.includes("--deneme");
if (!URL.canParse(siteUrl) || !siteUrl.startsWith("https://")) stop("Site adresini https:// ile yaz.");

let file;
try {
  file = parseEnv(readFileSync(envFile, "utf8"));
} catch {
  stop(`${envFile} okunamadı. Komutu proje klasöründe çalıştır.`);
}
const missing = fromFile.filter((name) => !file[name]?.trim());
if (missing.length > 0) stop(`${envFile} içinde eksik: ${missing.join(", ")}`);

let hidden = false;
const screen = new Writable({
  write(chunk, _encoding, done) {
    if (!hidden) process.stdout.write(chunk);
    done();
  },
});
const terminal = createInterface({ input: process.stdin, output: screen, terminal: process.stdin.isTTY });
terminal.setPrompt("> ");
const lines = terminal[Symbol.asyncIterator]();

async function ask(question, isValid, hint, secret = false) {
  for (;;) {
    console.log(question);
    terminal.prompt();
    hidden = secret;
    const { value, done } = await lines.next();
    hidden = false;
    if (secret) process.stdout.write("\n");
    if (done) stop("\nVazgeçildi, hiçbir şey kopyalanmadı.");
    const answer = value.trim().replace(/^(["'])(.*)\1$/, "$2");
    if (isValid(answer)) return answer;
    console.log(`  ${hint}`);
  }
}

console.log("Dört soru var. Yapıştırmak için sağ tıkla veya Ctrl+V kullan, sonra Enter'a bas.\n");
const values = {
  ...Object.fromEntries(fromFile.map((name) => [name, file[name].trim()])),
  SITE_URL: new URL(siteUrl).origin,
  UPSTASH_REDIS_REST_URL: await ask(
    "1/4 Upstash adresi (UPSTASH_REDIS_REST_URL)",
    (text) => /^https:\/\/[\w.-]+\.upstash\.io\/?$/.test(text),
    "https:// ile başlayıp upstash.io ile bitmeli.",
  ),
  UPSTASH_REDIS_REST_TOKEN: await ask(
    "2/4 Upstash token (yazarken görünmez)",
    (text) => /^[\w=+/-]{20,}$/.test(text),
    "Token eksik görünüyor; Upstash sayfasından yeniden kopyala.",
    true,
  ),
  CRON_SECRET: randomBytes(32).toString("hex"),
  DATA_CONTROLLER_NAME: await ask(
    "3/4 Aydınlatma metninde görünecek ad (herkes görür)",
    (text) => text.length >= 2 && !/["\\\r\n$]/.test(text),
    "En az 2 harf yaz; tırnak, ters bölü ve dolar işareti kullanma.",
  ),
  CONTACT_EMAIL: await ask(
    "4/4 Başvuru e-postası (herkes görür)",
    (text) => /^[^\s@"$\\]+@[^\s@"$\\]+\.[^\s@"$\\]+$/.test(text),
    "Geçerli bir e-posta yaz.",
  ),
};
terminal.close();

const text = Object.entries(values)
  .map(([name, value]) => `${name}="${value}"`)
  .join("\n");
// clip.exe Türkçe harfleri yalnızca UTF-16 ile doğru alır.
if (!isTrial) execFileSync("clip.exe", { input: Buffer.from(`\ufeff${text}`, "utf16le") });
console.log(`\n${isTrial ? "Deneme: panoya yazılmadı." : "Panoya kopyalandı."} ${Object.keys(values).length} ayar:`);
for (const name of Object.keys(values)) console.log(`  ${name}`);
