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

export function getRateLimitEnv() {
  return parseEnv(
    { UPSTASH_REDIS_REST_URL: httpsUrl, UPSTASH_REDIS_REST_TOKEN: z.string() },
    {
      UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
      UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    },
  );
}
