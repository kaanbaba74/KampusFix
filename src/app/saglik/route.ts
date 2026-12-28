import { connection } from "next/server";
import { isHealthy } from "@/lib/health";

// Uptime denetimi için. Yanıt neyin bozulduğunu, sürümü veya adresi söylemez; ayrıntı yalnızca logdadır.
export async function GET() {
  await connection();
  const healthy = await isHealthy();
  return Response.json(
    { durum: healthy ? "calisiyor" : "sorun-var" },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
