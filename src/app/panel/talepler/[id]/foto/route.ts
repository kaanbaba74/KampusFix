import { getRequestPhotoUrl } from "@/features/requests/request-photo-url";

// İmzalı adres sayfaya yazılmaz, istek anında üretilir; böylece geç yüklenen görselin süresi dolmuş olmaz.
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const url = await getRequestPhotoUrl((await params).id);
  return new Response(null, { status: 302, headers: { Location: url, "Cache-Control": "private, no-store" } });
}
