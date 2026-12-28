import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { requestPriorities, requestStatuses } from "@/lib/db-enums";
import { errorCode, logEvent } from "@/lib/log";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { statusTransitions } from "./status-transitions";

/** unchanged: seçilen değer zaten geçerli; changedMeanwhile: talep bu arada değişti, üzerine yazılmadı. */
export type ChangeResult = "changed" | "unchanged" | "invalid" | "notAllowed" | "changedMeanwhile" | "failed";

// from: kullanıcının ekranda gördüğü değer. Bu arada başkası değiştirdiyse işlem yapılmaz.
// Fazladan alan (title, created_by, işlemi yapan...) gelirse istek tümden reddedilir.
const statusSchema = z.strictObject({
  requestId: z.uuid(),
  from: z.enum(requestStatuses),
  to: z.enum(requestStatuses),
});
const prioritySchema = z.strictObject({
  requestId: z.uuid(),
  from: z.enum(requestPriorities),
  to: z.enum(requestPriorities),
});
const assigneeSchema = z.strictObject({
  requestId: z.uuid(),
  from: z.uuid().nullable(),
  to: z.uuid().nullable(),
  /** Ekrandaki talebin updated_at değeri */
  version: z.iso.datetime({ offset: true }),
});

type Change = { status: string } | { priority: string } | { assigned_to: string | null };

// Karşılaştırma ve yazma tek sorgudadır; aynı anda gelen iki işlemden yalnızca biri satırı bulur.
// Geçmiş kaydını veritabanı, oturumdaki kişinin adıyla yazar.
async function update(name: string, requestId: string, change: Change, column: string, expected: string): Promise<ChangeResult> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("requests")
    .update(change)
    .eq("id", requestId)
    .eq(column, expected)
    .select("id");
  if (error) {
    logEvent("error", `requests.${name}`, { code: errorCode(error) });
    return error.code === "23514" ? "notAllowed" : "failed";
  }
  // Çakışmada da yenilenir: ekran talebin güncel hâlini gösterir.
  revalidatePath("/panel", "layout");
  return data.length === 0 ? "changedMeanwhile" : "changed";
}

export async function changeRequestStatus(input: unknown): Promise<ChangeResult> {
  await requireRole("staff", "admin");
  const parsed = statusSchema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { requestId, from, to } = parsed.data;
  if (!statusTransitions[from].includes(to)) return "notAllowed";
  return update("changeRequestStatus", requestId, { status: to }, "status", from);
}

export async function changeRequestPriority(input: unknown): Promise<ChangeResult> {
  await requireRole("staff", "admin");
  const parsed = prioritySchema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { requestId, from, to } = parsed.data;
  if (from === to) return "unchanged";
  return update("changeRequestPriority", requestId, { priority: to }, "priority", from);
}

// Atanan kişi oturumla sorgulanamaz; bu yüzden eski değer yerine talebin sürümü karşılaştırılır.
// Atanan kişinin çalışan olduğunu veritabanı denetler.
export async function changeRequestAssignee(input: unknown): Promise<ChangeResult> {
  await requireRole("staff", "admin");
  const parsed = assigneeSchema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { requestId, from, to, version } = parsed.data;
  if (from === to) return "unchanged";
  return update("changeRequestAssignee", requestId, { assigned_to: to }, "updated_at", version);
}
