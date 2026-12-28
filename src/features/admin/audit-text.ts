import { describeChange } from "@/features/requests/detail-text";
import type { UserRole } from "@/lib/db-enums";
import { roleLabels } from "@/lib/role-labels";
import type { AuditAction } from "./audit-filter";
import type { AuditEntry } from "./audit-log";

export const auditActionLabels: Record<AuditAction, string> = {
  "request.status_changed": "Durum değişikliği",
  "request.priority_changed": "Öncelik değişikliği",
  "request.assignee_changed": "Atama değişikliği",
  "profile.role_changed": "Rol değişikliği",
};

export function actorLabel({ actor_id: id, actor_name: name }: Pick<AuditEntry, "actor_id" | "actor_name">) {
  if (!id) return "Silinmiş hesap veya sistem";
  return name ?? `Adı girilmemiş kişi (${id.slice(0, 4)})`;
}

export function targetLabel({ action, target_name: name, target_exists: exists }: Pick<AuditEntry, "action" | "target_name" | "target_exists">) {
  if (action !== "profile.role_changed") return exists ? `Talep: ${name}` : "Silinmiş talep";
  return exists ? `Kişi: ${name ?? "adı girilmemiş"}` : "Silinmiş hesap";
}

export function describeAudit({ action, old_value, new_value }: Pick<AuditEntry, "action" | "old_value" | "new_value">) {
  if (action !== "profile.role_changed") return describeChange({ action, old_value, new_value });
  return `Rol “${roleLabels[old_value as UserRole]}” iken “${roleLabels[new_value as UserRole]}” oldu.`;
}
