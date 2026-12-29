import Link from "next/link";
import { LinkPending } from "@/components/ui/link-pending";
import { formatDate } from "@/lib/format-date";
import { requestDetailHref } from "./detail-pages";
import { Icon } from "@/components/ui/icon";
import { CategoryChip } from "./category-chip";
import type { RequestSummary } from "./own-requests";
import { StatusBadge } from "./status-badge";

const listClass = "grid gap-4 md:grid-cols-2 lg:grid-cols-3";
const cardClass = "rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm";

/** Az talep varken kartlar genişler; satırın yanı boş kalmaz. */
const columnClass = (count: number) =>
  count === 1 ? "grid gap-4" : count === 2 ? "grid gap-4 md:grid-cols-2" : listClass;

type Props<Row> = {
  requests: Row[];
  /** Yalnızca personel listesinde: öncelik ve atanan kişi */
  note?: (request: Row) => string;
};

export function RequestList<Row extends RequestSummary>({ requests, note }: Props<Row>) {
  return (
    <ul className={columnClass(requests.length)}>
      {requests.map((request) => (
        // Başlıktaki bağlantı bütün kartı kaplar (after:inset-0).
        <li
          key={request.id}
          className={`${cardClass} relative flex min-w-0 flex-col gap-2 transition hover:border-primary hover:shadow-md`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CategoryChip category={request.category} />
            <StatusBadge status={request.status} />
          </div>
          <h3 className="max-w-full font-semibold wrap-anywhere">
            {/* prefetch kapalı: 20 satırlık liste 20 ek istek göndermesin. */}
            <Link href={requestDetailHref(request.id)} prefetch={false} className="inline-flex min-h-touch max-w-full items-center underline-offset-4 after:absolute after:inset-0 after:rounded-card hover:underline">
              {request.title}
              <LinkPending />
            </Link>
          </h3>
          <p className="flex max-w-full items-start gap-1.5 text-sm text-muted-foreground">
            <Icon name="pin" className="mt-0.5 size-4" />
            <span className="min-w-0 wrap-anywhere">{request.location}</span>
          </p>
          {note && <p className="max-w-full text-sm wrap-anywhere">{note(request)}</p>}
          <p className="mt-auto border-t border-border pt-3 text-sm text-muted-foreground">
            Açılış: <time dateTime={request.created_at}>{formatDate(request.created_at)}</time> · Son güncelleme:{" "}
            <time dateTime={request.updated_at}>{formatDate(request.updated_at)}</time>
          </p>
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
