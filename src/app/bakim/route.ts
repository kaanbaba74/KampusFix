import { removeExpiredPhotos } from "@/features/requests/photo-storage";
import { isMaintenanceCall } from "@/lib/maintenance";

// Vercel her gün bir kez çağırır (vercel.json). Oturumla değil, yalnızca bakım parolasıyla açılır. Tekrar çağrılması zararsızdır.
export async function GET(request: Request) {
  const reply = (status: number, durum: string) => Response.json({ durum }, { status, headers: { "Cache-Control": "no-store" } });
  if (!isMaintenanceCall(request.headers.get("authorization"))) return reply(401, "yetkisiz");
  return (await removeExpiredPhotos()) ? reply(200, "tamam") : reply(500, "sorun-var");
}
