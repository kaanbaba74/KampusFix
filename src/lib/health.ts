import "server-only";
import { logEvent } from "./log";
import { getPublicEnv } from "./public-env";
import { createTimedFetch } from "./supabase/timed-fetch";

const keepFor = 10_000;
let last: { at: number; result: Promise<boolean> } | undefined;

// Oturumsuz sorguyu veritabanı "yetki yok" (42501) diye reddeder. Bu yanıt; adresin, anahtarın, Data API'nin ve
// veritabanının çalıştığını gösterir, veri okumaz.
async function check() {
  try {
    const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: key } = getPublicEnv();
    const response = await createTimedFetch()(new URL("/rest/v1/requests?select=id&limit=1", url), { headers: { apikey: key } });
    const body: unknown = await response.json();
    if (typeof body === "object" && body && "code" in body && body.code === "42501") return true;
    logEvent("error", "health.failed", { http: response.status });
  } catch (error) {
    logEvent("error", "health.failed", { reason: error instanceof Error ? error.name : "unknown" });
  }
  return false;
}

/** Sonuç 10 saniye saklanır: herkese açık adres Supabase'e istek yağdırmak için kullanılamaz. Kullanıcı verisi içermez. */
export function isHealthy() {
  const now = Date.now();
  if (!last || now - last.at >= keepFor) last = { at: now, result: check() };
  return last.result;
}
