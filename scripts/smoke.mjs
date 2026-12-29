// Kullanım: npm run smoke -- https://adres
// Vercel'in giriş duvarı arkasındaki staging için VERCEL_BYPASS ortam değişkeni kullanılır; değeri yazdırılmaz.
import { checkSite } from "./smoke-checks.mjs";

const address = process.argv[2] ?? "";
if (!URL.canParse(address) || !address.startsWith("https://")) {
  console.error("Adres yaz. Örnek: npm run smoke -- https://kampusfix.vercel.app");
  process.exit(1);
}
const bypass = process.env.VERCEL_BYPASS;
const results = await checkSite(new URL(address).origin, bypass ? { "x-vercel-protection-bypass": bypass } : {});
for (const [name, passed] of results) console.log(`${passed ? "geçti" : "KALDI"}  ${name}`);
const failed = results.filter(([, passed]) => !passed).length;
console.log(`\n${results.length - failed}/${results.length} geçti`);
if (failed > 0) process.exitCode = 1;
