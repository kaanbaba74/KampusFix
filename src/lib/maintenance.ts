import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Bakım parolası tanımlı değilse veya kısaysa hiçbir çağrı kabul edilmez. */
export function isMaintenanceCall(authorization: string | null) {
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  if (secret.length < 32 || !authorization) return false;
  return timingSafeEqual(digest(authorization), digest(`Bearer ${secret}`));
}
