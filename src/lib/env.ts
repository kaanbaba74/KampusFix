import "server-only";
import { z } from "zod";
import { httpsUrl, parseEnv } from "./parse-env";

// Gizli değerler. Doğrulama kullanım anında yapılır; hesaplar açılmadan da build çalışır.
export function getSupabaseAdminEnv() {
  return parseEnv(
    { SUPABASE_SERVICE_ROLE_KEY: z.string() },
    { SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY },
  );
}

// E-postadaki bağlantıların dönüş adresi. Host başlığı istemciden geldiği için kullanılmaz.
export function getSiteUrl() {
  return new URL(parseEnv({ SITE_URL: httpsUrl }, { SITE_URL: process.env.SITE_URL }).SITE_URL).origin;
}

/** Aydınlatma metnindeki ad ve başvuru e-postası. Yayında zorunludur (deploy-env.ts); yerelde boşsa null döner. */
export function getDataController() {
  const name = process.env.DATA_CONTROLLER_NAME?.trim();
  const email = process.env.CONTACT_EMAIL?.trim();
  return name && email ? { name, email } : null;
}

export function getRateLimitEnv() {
  return parseEnv(
    { UPSTASH_REDIS_REST_URL: httpsUrl, UPSTASH_REDIS_REST_TOKEN: z.string() },
    {
      UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
      UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    },
  );
}
