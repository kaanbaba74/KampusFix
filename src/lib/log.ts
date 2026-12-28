import "server-only";
import { inspect, stripVTControlCharacters } from "node:util";
import { redactText } from "./redact";

type Level = "info" | "warn" | "error";
type Fields = Record<string, string | number | boolean | null | undefined>;

const maxFieldLength = 200;
const maxTextLength = 4_000;
const linePrefix = '{"time":';

function toLine(level: Level, event: string, fields: Fields, limit: number) {
  const safe = Object.entries(fields).map(([name, value]) => [name, typeof value === "string" ? redactText(value).slice(0, limit) : value]);
  return JSON.stringify({ time: new Date().toISOString(), level, event, ...Object.fromEntries(safe) });
}

/**
 * Sunucudaki tek log yolu: her satır bir JSON nesnesidir. Alanlara yalnızca kod, sayı ve sabit metin yazılır;
 * e-posta, ad, kimlik numarası, talep metni ve Supabase'in hata mesajı yazılmaz.
 */
export function logEvent(level: Level, event: string, fields: Fields = {}) {
  console[level](toLine(level, event, fields, maxFieldLength));
}

/** Supabase hatasından loga yazılabilecek tek bilgi. Kod yoksa servise ulaşılamamıştır. */
export const errorCode = (error: { code?: string } | null | undefined) => error?.code || "baglanti";

function describe(value: unknown, depth = 0): string {
  if (value instanceof Error) {
    const digest = "digest" in value && typeof value.digest === "string" ? ` digest=${value.digest}` : "";
    const cause = value.cause !== undefined && depth < 3 ? `\nneden: ${describe(value.cause, depth + 1)}` : "";
    return `${value.stack ?? `${value.name}: ${value.message}`}${digest}${cause}`;
  }
  // Nesnenin içeriği kullanıcı verisi taşıyabilir; yalnızca alan adları yazılır.
  if (typeof value === "object" && value !== null) return `{${Object.keys(value).join(",")}}`;
  return typeof value === "string" ? value : inspect(value);
}

/** Next.js ve kütüphaneler doğrudan console'a yazar; o satırlar da burada maskelenip aynı biçime çevrilir. */
export function structureConsole() {
  for (const method of ["log", "info", "warn", "error", "debug"] as const) {
    const write = console[method].bind(console);
    const level = method === "error" || method === "warn" ? method : "info";
    console[method] = (...args: unknown[]) => {
      if (args.length === 1 && typeof args[0] === "string" && args[0].startsWith(linePrefix)) return write(args[0]);
      const message = stripVTControlCharacters(args.map((arg) => describe(arg)).join(" ")).trim();
      if (message) write(toLine(level, "console", { message }, maxTextLength));
    };
  }
}
