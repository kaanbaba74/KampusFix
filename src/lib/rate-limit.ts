import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { getRateLimitEnv } from "./env";
import { logEvent } from "./log";
import { countInMemory } from "./rate-limit-memory";

const windowSeconds = 15 * 60;
const serviceTimeout = 1000;

// 15 dakikadaki en çok istek. Kampüste çok kişi aynı IP adresini paylaşır; bu yüzden `ip` sınırı geniştir.
// `account`, dağıtık denemeleri durdurur ama düşük olursa başkasının girişini kilitlemeye yarar; dar sınır ikisinin birleşimindedir.
const limits = {
  signIn: { ip: 100, account: 50, ipAndAccount: 10 },
  signUp: { ip: 60, account: 5 },
  requestPasswordReset: { ip: 60, account: 5 },
  resetPassword: { ip: 60 },
  createRequest: { account: 5 },
  uploadPhoto: { account: 10 },
  addComment: { account: 15 },
  confirmPassword: { account: 10 },
} satisfies Record<string, { ip?: number; account?: number; ipAndAccount?: number }>;

export type RateLimitedAction = keyof typeof limits;

// Vercel bu başlığı kendisi yazar. Son değer alınır: istemcinin başa eklediği uydurma adres sayılmaz.
async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",").at(-1)?.trim() || "bilinmiyor";
}

async function countInService(keys: string[]): Promise<number[]> {
  const env = getRateLimitEnv();
  const response = await fetch(new URL("/multi-exec", env.UPSTASH_REDIS_REST_URL), {
    method: "POST",
    headers: { Authorization: `Bearer ${env.UPSTASH_REDIS_REST_TOKEN}` },
    body: JSON.stringify(keys.flatMap((key) => [["INCR", key], ["EXPIRE", key, windowSeconds]])),
    cache: "no-store",
    signal: AbortSignal.timeout(serviceTimeout),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const results: unknown = await response.json();
  return keys.map((_key, index) => {
    const count = Array.isArray(results) ? results[index * 2]?.result : undefined;
    if (typeof count !== "number") throw new Error("beklenmeyen yanıt");
    return count;
  });
}

let loggedPeriod = 0;

/** İsteği sayar; sınır aşıldıysa true döner. `account`: e-posta veya kullanıcı kimliği. */
export async function isRateLimited(action: RateLimitedAction, account = "") {
  const ip = await clientIp();
  const subjects = { ip, account, ipAndAccount: `${ip}|${account}` };
  const period = Math.floor(Date.now() / 1000 / windowSeconds);
  // Staging ve üretim aynı sayaç veritabanını kullansa da sayaçları karışmaz.
  const site = process.env.VERCEL_ENV || "yerel";
  const rules = Object.entries(limits[action]).map(([kind, limit]) => {
    // Servise IP ve e-posta açık yazılmaz.
    const subject = createHash("sha256").update(subjects[kind as keyof typeof subjects]).digest("base64url");
    return { limit, key: `kampusfix:${site}:${action}:${kind}:${subject}:${period}` };
  });
  const keys = rules.map(({ key }) => key);

  let counts: number[];
  try {
    counts = await countInService(keys);
  } catch (error) {
    // Servis yoksa istek ne sınırsız kalır ne de reddedilir; aynı sınırlar bellekte sayılır.
    if (loggedPeriod !== period) {
      loggedPeriod = period;
      logEvent("warn", "rateLimit.memoryFallback", { reason: reason(error) });
    }
    counts = keys.map((key) => countInMemory(key, period));
  }
  return rules.some(({ limit }, index) => counts[index] > limit);
}

function reason(error: unknown) {
  if (!(error instanceof Error)) return "unknown";
  return error.message.startsWith("Ortam değişkenleri") ? "not_configured" : `${error.name} ${error.message}`;
}
