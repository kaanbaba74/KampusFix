import "server-only";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { userRoles } from "@/lib/db-enums";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const inputSchema = z.object({ userId: z.uuid(), role: z.enum(userRoles) });

const problems: Record<string, "notAllowed" | "ownRole" | "notFound"> = {
  "42501": "notAllowed",
  "23514": "ownRole",
  P0002: "notFound",
};

// Henüz bir adrese bağlı değil; yönetim ekranı Faz 12'de. İşlemi yapan kişi istekten değil oturumdan alınır.
export async function changeUserRole(input: unknown) {
  const actor = await requireRole("admin");
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return "invalid";

  const { error } = await createSupabaseAdminClient().rpc("change_user_role", {
    actor_id: actor.id,
    target_id: parsed.data.userId,
    new_role: parsed.data.role,
  });
  if (!error) return "changed";
  console.error(`[admin] changeUserRole: ${error.code || "bağlantı"}`);
  return problems[error.code] ?? "failed";
}
