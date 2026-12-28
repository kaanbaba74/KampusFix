import { statusLabels } from "@/features/requests/labels";
import type { Notification } from "./own-notifications";

export function describeNotification({ kind, new_status: status, request }: Pick<Notification, "kind" | "new_status" | "request">) {
  const title = request ? `“${request.title}”` : "Bir";
  return kind === "request_assigned" ? `${title} talebi sana atandı.` : `${title} talebinin yeni durumu: ${statusLabels[status!]}.`;
}
