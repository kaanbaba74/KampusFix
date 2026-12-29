import { z } from "zod";
import { httpsUrl, parseEnv } from "./src/lib/parse-env";
import { getPublicEnv } from "./src/lib/public-env";

/**
 * Vercel'de derleme başlarken çalışır: eksik veya hatalı ayarla yayın yapılmaz, bir önceki sürüm açık kalır.
 * Yerelde ve GitHub'da (VERCEL yok) derleme boş ayarlarla sürer. Hata yalnızca ayarın adını yazar, değerini değil.
 */
export function checkDeployEnv() {
  if (!process.env.VERCEL) return;
  getPublicEnv();
  const names = {
    SUPABASE_SERVICE_ROLE_KEY: z.string(),
    SITE_URL: httpsUrl.refine((value) => value.startsWith("https://"), { error: "yayında https:// ile başlamalı" }),
    UPSTASH_REDIS_REST_URL: httpsUrl,
    UPSTASH_REDIS_REST_TOKEN: z.string(),
    CRON_SECRET: z.string().min(32, { error: "en az 32 karakter olmalı" }),
    DATA_CONTROLLER_NAME: z.string(),
    CONTACT_EMAIL: z.email({ error: "geçerli bir e-posta olmalı" }),
  };
  parseEnv(names, Object.fromEntries(Object.keys(names).map((name) => [name, process.env[name]])) as Record<keyof typeof names, string | undefined>);
}
