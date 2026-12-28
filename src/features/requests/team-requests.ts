import "server-only";
import { requireRole } from "@/lib/auth";
import type { RequestPriority } from "@/lib/db-enums";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { RequestSummary } from "./own-requests";
import type { TeamFilter } from "./team-filter";

export type TeamRequest = RequestSummary & {
  priority: RequestPriority;
  /** self: bakan kişi, team: başka çalışan, null: atanmamış */
  assignee_kind: "self" | "team" | null;
  assignee_name: string | null;
};
export type TeamMember = { id: string; full_name: string | null };
export type Assignee = { assignee_id: string | null; assignee_name: string | null };

export const teamPageSize = 20;

function check(name: string, error: { code: string } | null) {
  if (error) throw new Error(`${name} okunamadı (${error.code || "bağlantı"})`);
}

// Atanan kişi yalnızca bu veritabanı fonksiyonlarından gelir; rolü onlar da denetler.
export async function getTeamRequestPage({ status, category, priority, assignee, page }: TeamFilter) {
  const user = await requireRole("staff", "admin");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_team_requests", {
    only_status: status ?? null,
    only_category: category ?? null,
    only_priority: priority ?? null,
    only_assignee: assignee === "mine" ? user.id : assignee === "none" ? null : (assignee ?? null),
    only_unassigned: assignee === "none",
    skip_rows: (page - 1) * teamPageSize,
    // Bir kayıt fazla istenir; geldiyse sonraki sayfa vardır.
    take_rows: teamPageSize + 1,
  });
  check("Talepler", error);
  const rows = data as TeamRequest[];
  return { requests: rows.slice(0, teamPageSize), hasNext: rows.length > teamPageSize };
}

/** Talebin atanabileceği kişiler. RLS çalışanlara yalnızca çalışanları gösterir. */
export async function getTeamMembers(): Promise<TeamMember[]> {
  await requireRole("staff", "admin");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name")
    .in("role", ["staff", "admin"])
    .order("full_name")
    .order("id")
    .limit(200);
  check("Çalışanlar", error);
  return data ?? [];
}

export async function getRequestAssignee(requestId: string): Promise<Assignee> {
  await requireRole("staff", "admin");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_request_assignee", { for_request: requestId });
  check("Atanan kişi", error);
  return (data as Assignee[])[0] ?? { assignee_id: null, assignee_name: null };
}
