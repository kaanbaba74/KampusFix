import { formatDate } from "@/lib/format-date";
import { categoryLabels } from "./labels";
import type { RequestSummary } from "./own-requests";
import { RequestPhoto } from "./request-photo";
import { StatusBadge } from "./status-badge";

const listClass = "flex flex-col gap-3";
const cardClass = "rounded-card border border-border bg-card p-4 text-card-foreground";

export function RequestList({ requests }: { requests: RequestSummary[] }) {
  return (
    <ul className={listClass}>
      {requests.map((request) => (
        <li key={request.id} className={`${cardClass} flex flex-col items-start gap-2`}>
          <StatusBadge status={request.status} />
          <h3 className="max-w-full font-semibold wrap-anywhere">{request.title}</h3>
          <p className="max-w-full text-sm text-muted-foreground wrap-anywhere">
            {categoryLabels[request.category]} · {request.location}
          </p>
          <p className="text-sm text-muted-foreground">
            Açılış: <time dateTime={request.created_at}>{formatDate(request.created_at)}</time> · Son güncelleme:{" "}
            <time dateTime={request.updated_at}>{formatDate(request.updated_at)}</time>
          </p>
          {request.photo_id && <RequestPhoto requestId={request.id} title={request.title} />}
        </li>
      ))}
    </ul>
  );
}

export function EmptyRequests({ children }: { children: React.ReactNode }) {
  return <div className={`${cardClass} flex flex-col items-start gap-3`}>{children}</div>;
}

export function RequestListSkeleton() {
  return (
    <div role="status" className={listClass}>
      <span className="sr-only">Talepler yükleniyor</span>
      {[1, 2, 3].map((key) => (
        <div key={key} aria-hidden="true" className={`${cardClass} flex flex-col gap-3`}>
          <div className="h-7 w-20 animate-pulse rounded-control bg-border" />
          <div className="h-5 w-3/4 animate-pulse rounded-control bg-border" />
          <div className="h-4 w-1/2 animate-pulse rounded-control bg-border" />
        </div>
      ))}
    </div>
  );
}
