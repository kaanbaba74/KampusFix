import "server-only";
import { format } from "node:util";

const mask = "[gizli]";
const secretEnvName = /KEY|SECRET|TOKEN|PASS|SUPABASE|UPSTASH|DATABASE/i;

const rules: [RegExp, string][] = [
  [/(cookie["']?\s*[:=]\s*)[^\n]+/gi, `$1${mask}`],
  [/\b(Bearer|Basic)\s+[\w.~+/=-]{8,}/gi, `$1 ${mask}`],
  [/\beyJ[\w-]+\.[\w-]+\.[\w-]*/g, mask],
  [/\bsb_secret_[\w-]+/g, mask],
  // Adres içindeki kullanıcı adı ve parola
  [/(:\/\/)[^\s/@]{1,256}@/g, `$1${mask}@`],
  [
    /((?:password|passwd|parola|şifre|sifre|secret|token|api[-_]?key|authorization)["']?\s*[:=]\s*)("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|[^\s,;&}]+)/gi,
    `$1${mask}`,
  ],
  [/[\w.+-]{1,64}(?:@|%40)[\w-]{1,63}(?:\.[\w-]{1,63}){0,4}\.[a-z]{2,}/gi, mask],
  // Türkiye cep telefonu ve T.C. kimlik numarası
  [/(?:\+90|\b0)[\s(-]*5\d{2}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}\b/g, mask],
  [/\b[1-9]\d{10}\b/g, mask],
];

export function redactText(text: string) {
  let result = text;
  for (const [name, value] of Object.entries(process.env)) {
    if (value && value.length >= 8 && secretEnvName.test(name) && !name.startsWith("NEXT_PUBLIC_")) {
      result = result.replaceAll(value, mask);
    }
  }
  return rules.reduce((current, [pattern, replacement]) => current.replace(pattern, replacement), result);
}

// Next.js yakalanmayan sunucu hatalarını doğrudan console'a yazar; maskeleme bu yüzden burada yapılır.
export function redactConsole() {
  for (const method of ["log", "info", "warn", "error", "debug"] as const) {
    const write = console[method].bind(console);
    console[method] = (...args: unknown[]) => write(redactText(format(...args)));
  }
}
