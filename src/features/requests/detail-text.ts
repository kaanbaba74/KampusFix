import type { RequestPriority, RequestStatus } from "@/lib/db-enums";
import { priorityLabels, statusLabels } from "./labels";
import type { PersonKind, RequestChange } from "./request-detail";

const kindLabels: Record<PersonKind, string> = {
  self: "Sen",
  owner: "Talep sahibi",
  team: "Destek ekibi",
  unknown: "Silinmiş hesap veya sistem",
};

/** Ad yalnızca görmeye yetkisi olana gelir; öğrenci için her zaman boştur. */
export const personLabel = (kind: PersonKind, name: string | null) =>
  name && kind !== "self" ? `${kindLabels[kind]} · ${name}` : kindLabels[kind];

const assignee = (name: string) => name || "adı bilinmeyen kişi";

export function describeChange({ action, old_value: from, new_value: to }: Pick<RequestChange, "action" | "old_value" | "new_value">) {
  switch (action) {
    case "request.status_changed":
      return `Durum “${statusLabels[from as RequestStatus]}” iken “${statusLabels[to as RequestStatus]}” oldu.`;
    case "request.priority_changed":
      return `Öncelik “${priorityLabels[from as RequestPriority]}” iken “${priorityLabels[to as RequestPriority]}” oldu.`;
    case "request.assignee_changed":
      if (to === null) return `Atama kaldırıldı. Önceki kişi: ${assignee(from ?? "")}.`;
      return `Atanan kişi: ${assignee(to)}.${from === null ? "" : ` Önceki kişi: ${assignee(from)}.`}`;
  }
}
