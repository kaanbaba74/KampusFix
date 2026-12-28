import { getUnreadCount } from "@/features/notifications/own-notifications";

export async function GET() {
  return Response.json({ count: await getUnreadCount() }, { headers: { "Cache-Control": "private, no-store" } });
}
