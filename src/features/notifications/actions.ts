"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { ChangeFormState } from "@/components/ui/change-form";
import { requestDetailHref } from "@/features/requests/detail-pages";
import { requireRole } from "@/lib/auth";
import { fieldsOf } from "@/lib/form-fields";
import { errorCode, logEvent } from "@/lib/log";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { notificationMessages } from "./messages";

const oneSchema = z.strictObject({ notificationId: z.uuid() });
const allSchema = z.strictObject({ upTo: z.iso.datetime({ offset: true }) });

function logProblem(name: string, error: { code: string }): ChangeFormState {
  logEvent("error", `notifications.${name}`, { code: errorCode(error) });
  return { message: notificationMessages.failed };
}

// Yalnızca oturum sahibinin bildirimi güncellenir; başkasının veya olmayanın kimliği aynı yanıtı alır.
async function markOne(name: string, formData: FormData): Promise<{ requestId: string } | ChangeFormState> {
  const user = await requireRole("student", "staff", "admin");
  const input = oneSchema.safeParse(fieldsOf(formData));
  if (!input.success) return { message: notificationMessages.invalid };
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("id", input.data.notificationId)
    .eq("recipient_id", user.id)
    .select("request_id");
  if (error) return logProblem(name, error);
  revalidatePath("/panel", "layout");
  return data[0] ? { requestId: data[0].request_id } : { message: notificationMessages.notFound };
}

export async function markNotificationRead(_state: ChangeFormState, formData: FormData): Promise<ChangeFormState> {
  const result = await markOne("markNotificationRead", formData);
  return "requestId" in result ? { done: true, message: notificationMessages.read } : result;
}

/** Okundu yapar ve talebi açar. Gidilecek talep formdan değil bildirimin kendisinden alınır. */
export async function openNotification(_state: ChangeFormState, formData: FormData): Promise<ChangeFormState> {
  const result = await markOne("openNotification", formData);
  if (!("requestId" in result)) return result;
  redirect(requestDetailHref(result.requestId));
}

/** upTo: ekrandaki en yeni bildirimin zamanı. Kullanıcının henüz görmediği bildirim okunmamış kalır. */
export async function markAllNotificationsRead(_state: ChangeFormState, formData: FormData): Promise<ChangeFormState> {
  const user = await requireRole("student", "staff", "admin");
  const input = allSchema.safeParse(fieldsOf(formData));
  if (!input.success) return { message: notificationMessages.invalid };
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("recipient_id", user.id)
    .eq("is_read", false)
    .lte("created_at", input.data.upTo);
  if (error) return logProblem("markAllNotificationsRead", error);
  revalidatePath("/panel", "layout");
  return { done: true, message: notificationMessages.allRead };
}
