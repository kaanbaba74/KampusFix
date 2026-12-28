import "server-only";
import { requireRole } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuditAction, AuditFilter } from "./audit-filter";

export type AuditEntry = {
  id: number;
  created_at: string;
  action: AuditAction;
  record_id: string;
  /** Talebin başlığı veya rolü değişen kişinin adı; kayıtta tutulmaz, okunurken bulunur. */
  target_name: string | null;
  target_exists: boolean;
  old_value: string | null;
  new_value: string | null;
  actor_id: string | null;
  actor_name: string | null;
};

export const auditPageSize = 20;

// Yalnızca okuma vardır; kaydı veritabanı yazar, değiştirme ve silme yetkisi kimsede yoktur.
export async function getAuditPage({ action, actor, from, to, page }: AuditFilter) {
  await requireRole("admin");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_audit_log", {
    only_action: action ?? null,
    only_actor: actor ?? null,
    from_day: from ?? null,
    to_day: to ?? null,
    skip_rows: (page - 1) * auditPageSize,
    // Bir kayıt fazla istenir; geldiyse sonraki sayfa vardır.
    take_rows: auditPageSize + 1,
  });
  if (error) throw new Error(`Denetim kaydı okunamadı (${error.code || "bağlantı"})`);
  const rows = data as AuditEntry[];
  return { entries: rows.slice(0, auditPageSize), hasNext: rows.length > auditPageSize };
}
