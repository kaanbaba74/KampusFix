import { formatDateTime } from "@/lib/format-date";
import { requestDetailHref, type DetailPages } from "./detail-pages";
import { describeChange, personLabel } from "./detail-text";
import { Pager } from "@/components/ui/pager";
import { getRequestComments, getRequestHistory } from "./request-detail";

type Props = { requestId: string; pages: DetailPages };

const listClass = "flex flex-col gap-3";
const cardClass = "rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm";
const emptyText = (page: number, text: string) => <p className={cardClass}>{page > 1 ? "Bu sayfada kayıt yok." : text}</p>;

function Entry({ person, time, children }: { person: string; time: string; children: React.ReactNode }) {
  return (
    <li className={`${cardClass} flex flex-col gap-2`}>
      <p className="text-sm text-muted-foreground wrap-anywhere">
        <span className="font-medium text-card-foreground">{person}</span> ·{" "}
        <time dateTime={time}>{formatDateTime(time)}</time>
      </p>
      {children}
    </li>
  );
}

export async function CommentList({ requestId, pages }: Props) {
  const { rows, hasNext } = await getRequestComments(requestId, pages.comments);
  return (
    <>
      {rows.length === 0 ? (
        emptyText(pages.comments, "Henüz yorum yok.")
      ) : (
        <ol className={listClass}>
          {rows.map(({ id, body, created_at, author_kind, author_name }) => (
            <Entry key={id} person={personLabel(author_kind, author_name)} time={created_at}>
              <p className="whitespace-pre-wrap wrap-anywhere">{body}</p>
            </Entry>
          ))}
        </ol>
      )}
      <Pager
        label="Yorum sayfaları"
        page={pages.comments}
        hasNext={hasNext}
        href={(comments) => `${requestDetailHref(requestId, { ...pages, comments })}#yorumlar`}
      />
    </>
  );
}

export async function HistoryList({ requestId, pages }: Props) {
  const { rows, hasNext } = await getRequestHistory(requestId, pages.history);
  return (
    <>
      {rows.length === 0 ? (
        emptyText(pages.history, "Talebin durumu henüz değişmedi.")
      ) : (
        <ol className={listClass}>
          {rows.map((change, index) => (
            <Entry key={index} person={personLabel(change.actor_kind, change.actor_name)} time={change.changed_at}>
              <p className="wrap-anywhere">{describeChange(change)}</p>
            </Entry>
          ))}
        </ol>
      )}
      <Pager
        label="Geçmiş sayfaları"
        page={pages.history}
        hasNext={hasNext}
        href={(history) => `${requestDetailHref(requestId, { ...pages, history })}#gecmis`}
      />
    </>
  );
}

export function TimelineSkeleton({ label }: { label: string }) {
  return (
    <div role="status" className={listClass}>
      <span className="sr-only">{label}</span>
      {[1, 2].map((key) => (
        <div key={key} aria-hidden="true" className={`${cardClass} flex flex-col gap-3`}>
          <div className="h-4 w-1/2 animate-pulse rounded-control bg-border" />
          <div className="h-5 w-3/4 animate-pulse rounded-control bg-border" />
        </div>
      ))}
    </div>
  );
}
