import "server-only";
import type { Instrumentation } from "next";

// Sunucu başlarken bir kez çalışır.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    const { structureConsole } = await import("@/lib/log");
    structureConsole();
  }
}

// Kullanıcının gördüğü hata kodunu (digest) sayfayla eşleştirir. İstenen adres ve başlıklar yazılmaz: kimlik ve çerez taşır.
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logEvent } = await import("@/lib/log");
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : undefined;
  logEvent("error", "request.failed", { digest, route: context.routePath, type: context.routeType, method: request.method });
};
