import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass, secondaryButtonClass } from "@/components/ui/button-class";
import { FocusedNotice } from "@/components/ui/focused-notice";
import { textLinkClass } from "@/components/ui/text-link-class";
import { statusLabels } from "@/features/requests/labels";
import { requestMessages } from "@/features/requests/messages";
import { getOwnRequestPage } from "@/features/requests/own-requests";
import { parseRequestFilter, requestListHref, type RequestFilter } from "@/features/requests/request-filter";
import { EmptyRequests, RequestList, RequestListSkeleton } from "@/features/requests/request-list";
import { requireRole } from "@/lib/auth";
import { requestStatuses } from "@/lib/db-enums";

export const metadata: Metadata = { title: "Taleplerim" };

export default async function RequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole("student");
  const params = await searchParams;
  const filter = parseRequestFilter(params);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title">Taleplerim</h1>
        <Link href="/panel/talepler/yeni" className={buttonClass}>
          Yeni talep
        </Link>
      </div>
      {params.bildirim === "talep-acildi" && <FocusedNotice>{requestMessages.created}</FocusedNotice>}
      <nav aria-label="Duruma göre süz">
        <ul className="flex flex-wrap gap-2">
          {[undefined, ...requestStatuses].map((status) => {
            const isCurrent = filter.status === status;
            return (
              <li key={status ?? "all"}>
                <Link
                  href={requestListHref({ status })}
                  aria-current={isCurrent ? "true" : undefined}
                  className={isCurrent ? buttonClass : secondaryButtonClass}
                >
                  {status ? statusLabels[status] : "Tümü"}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {/* key: süzgeç veya sayfa değişince iskelet yeniden gösterilir. */}
      <Suspense key={requestListHref(filter)} fallback={<RequestListSkeleton />}>
        <RequestPage filter={filter} />
      </Suspense>
    </div>
  );
}

async function RequestPage({ filter }: { filter: RequestFilter }) {
  const { requests, hasNext } = await getOwnRequestPage(filter);
  const { status, page } = filter;

  if (requests.length === 0) {
    return (
      <EmptyRequests>
        {page > 1 ? (
          <>
            <p>Bu sayfada talep yok.</p>
            <Link href={requestListHref({ status })} className={textLinkClass}>
              İlk sayfaya dön
            </Link>
          </>
        ) : status ? (
          <>
            <p>Durumu “{statusLabels[status]}” olan talebin yok.</p>
            <Link href={requestListHref()} className={textLinkClass}>
              Bütün taleplerimi göster
            </Link>
          </>
        ) : (
          <p>Henüz talebin yok. Kampüste bir arıza görürsen yeni talep açabilirsin.</p>
        )}
      </EmptyRequests>
    );
  }

  return (
    <>
      <section aria-labelledby="talep-listesi">
        <h2 id="talep-listesi" className="sr-only">
          Talepler
        </h2>
        <RequestList requests={requests} />
      </section>
      {(page > 1 || hasNext) && (
        <nav aria-label="Sayfalar" className="flex flex-wrap items-center gap-3">
          {page > 1 && (
            <Link href={requestListHref({ status, page: page - 1 })} className={secondaryButtonClass}>
              Önceki
            </Link>
          )}
          <span>Sayfa {page}</span>
          {hasNext && (
            <Link href={requestListHref({ status, page: page + 1 })} className={secondaryButtonClass}>
              Sonraki
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
