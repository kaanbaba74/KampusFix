import type { RequestStatus } from "@/lib/db-enums";

const statuses: Record<RequestStatus, { label: string; className: string }> = {
  new: { label: "Yeni", className: "bg-status-new text-status-new-foreground" },
  progress: { label: "Devam ediyor", className: "bg-status-progress text-status-progress-foreground" },
  resolved: { label: "Çözüldü", className: "bg-status-resolved text-status-resolved-foreground" },
  closed: { label: "Kapandı", className: "bg-status-closed text-status-closed-foreground" },
};

export function StatusBadge({ status }: { status: RequestStatus }) {
  const { label, className } = statuses[status];
  return (
    <span className={`inline-block rounded-control px-2 py-1 text-sm font-medium ${className}`}>{label}</span>
  );
}
