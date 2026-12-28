import "server-only";

// Sunucu başlarken bir kez çalışır.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.NODE_ENV === "production") {
    const { redactConsole } = await import("@/lib/redact");
    redactConsole();
  }
}
