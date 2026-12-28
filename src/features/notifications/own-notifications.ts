import "server-only";
import { requireRole } from "@/lib/auth";
import type { NotificationKind, RequestStatus } from "@/lib/db-enums";
import { errorCode, logEvent } from "@/lib/log";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type Notification = {
  id: string;
  kind: NotificationKind;
  request_id: string;
  new_status: RequestStatus | null;
  is_read: boolean;
  created_at: string;
  /** Kullanıcı talebi artık göremiyorsa boş gelir. */
  request: { title: string } | null;
};

export const notificationPageSize = 20;

export async function getNotificationPage(page: number) {
  const user = await requireRole("student", "staff", "admin");
  const supabase = await createSupabaseServerClient();
  const from = (page - 1) * notificationPageSize;
  const { data, error } = await supabase
    .from("notifications")
    .select("id, kind, request_id, new_status, is_read, created_at, request:requests(title)")
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    // Bir kayıt fazla istenir; geldiyse sonraki sayfa vardır.
    .range(from, from + notificationPageSize)
    .overrideTypes<Notification[], { merge: false }>();
  if (error) throw new Error(`Bildirimler okunamadı (${error.code || "bağlantı"})`);
  return { notifications: data.slice(0, notificationPageSize), hasNext: data.length > notificationPageSize };
}

/** Menüdeki sayı. Okunamazsa sayfa bozulmasın diye boş döner; menüde sayı görünmez. */
export async function getUnreadCount(): Promise<number | null> {
  const user = await requireRole("student", "staff", "admin");
  const supabase = await createSupabaseServerClient();
  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", user.id)
    .eq("is_read", false);
  if (error) logEvent("error", "notifications.getUnreadCount", { code: errorCode(error) });
  return error ? null : count;
}
