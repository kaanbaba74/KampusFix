// Yedek alır:          npm run yedek -- <klasör>
// Geri dönüş hazırlar: npm run yedek:geri -- <yedek klasörü>   (yalnızca SQL dosyası yazar, veritabanına dokunmaz)
// Yedek; e-posta, parola özeti ve fotoğraf içerir. Proje klasörünün dışına, şifreli bir yere konur.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { backupSql, restoreSql, tables } from "./backup-sql.mjs";

function stop(message) {
  console.error(message);
  process.exit(1);
}
const countsOf = (data) => tables.map((table) => `  ${table}: ${data[table].length}`).join("\n");

const [mode, target] = process.argv.slice(2);
if (!target) stop("Klasör yaz. Örnek: npm run yedek -- D:/KampusFix-yedek");

if (mode === "geri") {
  const data = JSON.parse(readFileSync(join(target, "veri.json"), "utf8"));
  const file = join(target, "geri-yukle.sql");
  writeFileSync(file, restoreSql(data), { mode: 0o600 });
  console.log(`Yazıldı: ${file}\n${countsOf(data)}`);
  process.exit(0);
}

const fromProject = relative(process.cwd(), resolve(target));
if (!fromProject.startsWith("..") && !isAbsolute(fromProject)) stop("Yedek proje klasörünün içine yazılmaz; başka bir klasör seç.");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
// Proje, ayar dosyasındaki adresten bulunur; veri ve fotoğraflar böylece hep aynı projeden gelir.
const project = /^https:\/\/([a-z]{20})\.supabase\.co\/?$/.exec(url)?.[1];
if (!project || !key) stop("NEXT_PUBLIC_SUPABASE_URL veya SUPABASE_SERVICE_ROLE_KEY eksik ya da hatalı.");

let data;
try {
  // Sorgu dosyadan verilir: Windows kabuğu uzun ve tırnaklı metni bozabilir. Dosyada veri yoktur.
  const sqlFile = join(mkdtempSync(join(tmpdir(), "kampusfix-")), "yedek.sql");
  writeFileSync(sqlFile, backupSql);
  const command = `npx -y supabase@3.8.0 db query --remote=${project} --read-only --output-format json --file "${sqlFile}"`;
  const output = execFileSync(command, { encoding: "utf8", maxBuffer: 1024 ** 3, shell: true, stdio: ["ignore", "pipe", "pipe"] });
  data = JSON.parse(output.slice(output.indexOf("{"))).rows[0].yedek;
} catch {
  // Hatanın ayrıntısı kullanıcı verisi taşıyabilir; ekrana yazılmaz.
  stop("Veritabanı okunamadı. Supabase CLI girişini ve internet bağlantısını kontrol et.");
}

const folder = join(resolve(target), `${project}-${new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-")}`);
mkdirSync(join(folder, "fotograflar"), { recursive: true });
writeFileSync(join(folder, "veri.json"), JSON.stringify(data), { mode: 0o600 });

const storage = createClient(url, key, { auth: { persistSession: false } }).storage.from("request-photos");
let missing = 0;
for (const { id } of data["public.request_photos"]) {
  const file = await storage.download(`${id}.webp`);
  // Yedek alınırken yarım kalmış bir yüklemenin dosyası olmayabilir.
  if (file.error) missing++;
  else writeFileSync(join(folder, "fotograflar", `${id}.webp`), Buffer.from(await file.data.arrayBuffer()), { mode: 0o600 });
}
console.log(`Yedek: ${folder}\n${countsOf(data)}\n  dosyası bulunamayan fotoğraf: ${missing}`);
if (missing > 0) process.exitCode = 1;
