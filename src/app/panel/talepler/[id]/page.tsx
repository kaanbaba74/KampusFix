import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { textLinkClass } from "@/components/ui/text-link-class";
import { CommentForm } from "@/features/requests/comment-form";
import { parseDetailPages, requestDetailHref } from "@/features/requests/detail-pages";
import { CategoryChip } from "@/features/requests/category-chip";
import { priorityLabels } from "@/features/requests/labels";
import { getRequestDetail } from "@/features/requests/request-detail";
import { requestListHref } from "@/features/requests/request-filter";
import { RequestPhoto } from "@/features/requests/request-photo";
import { CommentList, HistoryList, TimelineSkeleton } from "@/features/requests/request-timeline";
import { StatusBadge } from "@/features/requests/status-badge";
import { teamListHref } from "@/features/requests/team-filter";
import { TeamPanel } from "@/features/requests/team-panel";
import { formatDateTime } from "@/lib/format-date";

// Talebin başlığı sekmeye yazılmaz; böylece yetkisiz istekte de aynı kalır.
export const metadata: Metadata = { title: "Talep detayı" };

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function RequestDetailPage({ params, searchParams }: Props) {
  const { request, viewer } = await getRequestDetail((await params).id);
  const pages = parseDetailPages(await searchParams);
  const isStudent = viewer.role === "student";
  const facts = [
    ["Konum", request.location],
    ["Öncelik", priorityLabels[request.priority]],
    ["Açılış", <time key="t" dateTime={request.created_at}>{formatDateTime(request.created_at)}</time>],
    ["Son güncelleme", <time key="t" dateTime={request.updated_at}>{formatDateTime(request.updated_at)}</time>],
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <Link href={isStudent ? requestListHref() : teamListHref()} className={textLinkClass}>
          {isStudent ? "Taleplerime dön" : "Taleplere dön"}
        </Link>
        <h1 className="max-w-full text-title wrap-anywhere">{request.title}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <CategoryChip category={request.category} />
          <StatusBadge status={request.status} />
        </div>
      </div>

      <section
        aria-label="Talep bilgileri"
        className="flex flex-col gap-4 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm"
      >
        <p className="whitespace-pre-wrap wrap-anywhere">{request.description}</p>
        <dl className="grid gap-3 border-t border-border pt-4 sm:grid-cols-2">
          {facts.map(([name, value]) => (
            <div key={name}>
              <dt className="text-sm text-muted-foreground">{name}</dt>
              <dd className="wrap-anywhere">{value}</dd>
            </div>
          ))}
        </dl>
        {request.photo_id && <RequestPhoto requestId={request.id} title={request.title} />}
      </section>

      {!isStudent && (
        <Suspense fallback={<TimelineSkeleton label="İşlemler yükleniyor" />}>
          <TeamPanel request={request} viewerId={viewer.id} />
        </Suspense>
      )}

      <section id="yorumlar" aria-labelledby="yorumlar-baslik" className="flex scroll-mt-4 flex-col gap-4">
        <h2 id="yorumlar-baslik" className="text-heading">
          Yorumlar
        </h2>
        {request.status === "closed" ? (
          <p className="text-muted-foreground">
            Bu talep kapandığı için yeni yorum yazılamaz.
            {isStudent && " Sorun sürüyorsa yeni talep açabilirsin."}
          </p>
        ) : pages.comments > 1 ? (
          <Link href={`${requestDetailHref(request.id, { history: pages.history })}#yorumlar`} className={textLinkClass}>
            Yorum yazmak için ilk sayfaya dön
          </Link>
        ) : (
          <CommentForm
            requestId={request.id}
            submissionId={randomUUID()}
            audience={
              isStudent
                ? "Yorumunu destek ekibi görür."
                : "Yorumunu talebin sahibi de görür; yalnızca personelin göreceği not özelliği yok."
            }
          />
        )}
        {/* key: sayfa değişince iskelet yeniden gösterilir. */}
        <Suspense key={pages.comments} fallback={<TimelineSkeleton label="Yorumlar yükleniyor" />}>
          <CommentList requestId={request.id} pages={pages} />
        </Suspense>
      </section>

      <section id="gecmis" aria-labelledby="gecmis-baslik" className="flex scroll-mt-4 flex-col gap-4">
        <h2 id="gecmis-baslik" className="text-heading">
          {viewer.role === "admin" ? "Değişiklik geçmişi" : "Durum geçmişi"}
        </h2>
        <Suspense key={pages.history} fallback={<TimelineSkeleton label="Geçmiş yükleniyor" />}>
          <HistoryList requestId={request.id} pages={pages} />
        </Suspense>
      </section>
    </div>
  );
}
