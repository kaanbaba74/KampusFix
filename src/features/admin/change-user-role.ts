import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import { userRoles } from "@/lib/db-enums";
import { errorCode, logEvent } from "@/lib/log";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { confirmPassword } from "./confirm-password";

// from: yöneticinin ekranda gördüğü rol. Fazladan alan (actor_id, email...) gelirse istek tümden reddedilir.
const inputSchema = z.strictObject({
  userId: z.uuid(),
  from: z.enum(userRoles),
  to: z.enum(userRoles),
  password: z.string().min(1).max(200),
});

const problems = {
  "42501": "notAllowed",
  "23514": "ownRole",
  P0002: "notFound",
  PT409: "changedMeanwhile",
  PT412: "emailNotConfirmed",
} as const;
type Problem = (typeof problems)[keyof typeof problems];

export type RoleChangeResult =
  | "changed" | "unchanged" | "invalid" | "tooManyRequests" | "wrongPassword" | "failed" | Problem;

// İşlemi yapan kişi istekten değil oturumdan alınır. Kuralların hepsini veritabanı da denetler.
export async function changeUserRole(input: unknown): Promise<RoleChangeResult> {
  const actor = await requireRole("admin");
  const parsed = inputSchema.safeParse(input);
  if (!parsed.success) return "invalid";
  const { userId, from, to, password } = parsed.data;
  if (userId === actor.id) return "ownRole";
  if (from === to) return "unchanged";

  const confirmation = await confirmPassword(actor, password);
  if (confirmation !== "confirmed") return confirmation;

  const { error } = await createSupabaseAdminClient().rpc("change_user_role", {
    actor_id: actor.id,
    target_id: userId,
    expected_role: from,
    new_role: to,
  });
  // Çakışmada da yenilenir: ekran kişinin güncel rolünü gösterir.
  revalidatePath("/panel", "layout");
  if (!error) return "changed";
  logEvent("error", "admin.changeUserRole", { code: errorCode(error) });
  return problems[error.code as keyof typeof problems] ?? "failed";
}
