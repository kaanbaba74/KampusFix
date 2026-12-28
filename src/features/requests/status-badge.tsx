import type { RequestStatus } from "@/lib/db-enums";
import { statusLabels } from "./labels";

const classNames: Record<RequestStatus, string> = {
  new: "bg-status-new text-status-new-foreground",
  progress: "bg-status-progress text-status-progress-foreground",
  resolved: "bg-status-resolved text-status-resolved-foreground",
  closed: "bg-status-closed text-status-closed-foreground",
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  return (
    <span className={`inline-block rounded-control px-2 py-1 text-sm font-medium ${classNames[status]}`}>
      {statusLabels[status]}
    </span>
  );
}
