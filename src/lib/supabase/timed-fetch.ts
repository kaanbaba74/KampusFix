import "server-only";
import { logEvent } from "@/lib/log";
import { timeLimits } from "./time-limits";

/** Kimlik ve sorgu içermeyen kısa ad: rest/requests, rest/rpc/get_users, auth/user, storage/object */
export function describeCall(url: string) {
  const [service = "", , ...rest] = new URL(url).pathname.split("/").filter(Boolean);
  return [service, ...rest.slice(0, rest[0] === "rpc" ? 2 : 1)].join("/");
}

/**
 * Supabase istemcilerinin kullandığı fetch. Yanıt vermeyen servis isteği sonsuza dek bekletmez; yavaş ve başarısız
 * çağrılar loga düşer. stop verilirse ve tetiklenmişse yeni çağrı yapılmaz.
 */
export function createTimedFetch(stop?: AbortSignal): typeof fetch {
  return async (input, init) => {
    const url = input instanceof Request ? input.url : String(input);
    const call = describeCall(url);
    const isUpload = init?.method === "POST" && url.includes("/storage/v1/object/") && !url.includes("/object/sign/");
    const limit = AbortSignal.timeout(isUpload ? timeLimits.upload : timeLimits.call);
    const signals = [limit, init?.signal, stop].filter((signal) => signal instanceof AbortSignal);
    const start = performance.now();
    const ms = () => Math.round(performance.now() - start);
    try {
      // no-store: kullanıcıya özel yanıt Next.js'in ortak önbelleğine hiçbir koşulda girmez.
      const response = await fetch(input, { ...init, cache: "no-store", signal: AbortSignal.any(signals) });
      if (response.status >= 500) logEvent("error", "supabase.failed", { call, http: response.status, ms: ms() });
      else if (ms() >= timeLimits.slow) logEvent("warn", "supabase.slow", { call, ms: ms() });
      return response;
    } catch (error) {
      if (stop?.aborted) throw new DOMException("Supabase beklenmedi", "AbortError");
      logEvent("error", limit.aborted ? "supabase.timeout" : "supabase.unreachable", { call, ms: ms() });
      // AbortError yeniden denenmez; aksi hâlde kütüphane her denemede süreyi baştan beklerdi.
      if (limit.aborted) throw new DOMException("Supabase zamanında yanıt vermedi", "AbortError");
      throw error;
    }
  };
}

/**
 * Oturum denetimi için toplam süre sınırı. Kütüphane, süresi dolmuş oturumu yenilerken ulaşamadığı servisi 30 saniye
 * boyunca yeniden dener. Süre dolunca null döner ve denemeler durur.
 */
export async function withSessionLimit<Result>(run: (fetchWithStop: typeof fetch) => Promise<Result>): Promise<Result | null> {
  const stop = new AbortController();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<null>((resolve) => {
    timer = setTimeout(() => {
      stop.abort();
      logEvent("error", "supabase.session_timeout", { ms: timeLimits.session });
      resolve(null);
    }, timeLimits.session);
  });
  try {
    return await Promise.race([run(createTimedFetch(stop.signal)), expired]);
  } finally {
    clearTimeout(timer);
  }
}
