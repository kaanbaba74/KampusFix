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
    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${classNames[status]}`}>
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {statusLabels[status]}
    </span>
  );
}
