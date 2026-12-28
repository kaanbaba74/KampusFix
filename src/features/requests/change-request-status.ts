import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { requestStatuses } from "@/lib/db-enums";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { statusTransitions } from "./status-transitions";

// from: kullanıcının ekranda gördüğü durum. Bu arada başkası değiştirdiyse işlem yapılmaz.
const inputSchema = z.strictObject({
  requestId: z.uuid(),
  from: z.enum(requestStatuses),
  to: z.enum(requestStatuses),
});

// Henüz bir adrese bağlı değil; personel ekranı Faz 11'de. Geçmiş kaydını veritabanı, oturumdaki kişinin adıyla yazar.
export async function changeRequestStatus(input: unknown) {
  await requireRole("staff", "admin");
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { requestId, from, to } = parsed.data;
  if (!statusTransitions[from].includes(to)) return "notAllowed";

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("requests")
    .update({ status: to })
    .eq("id", requestId)
    .eq("status", from)
    .select("id");
  if (error) {
    console.error(`[requests] changeRequestStatus: ${error.code || "bağlantı"}`);
    return error.code === "23514" ? "notAllowed" : "failed";
  }
  if (data.length === 0) return "changedMeanwhile";
  revalidatePath("/panel", "layout");
  return "changed";
}
