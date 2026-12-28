import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { textLinkClass } from "@/components/ui/text-link-class";
import { priorityLabels } from "@/features/requests/labels";
import { Pager } from "@/components/ui/pager";
import { EmptyRequests, RequestList, RequestListSkeleton } from "@/features/requests/request-list";
import { parseTeamFilter, teamListHref, type TeamFilter } from "@/features/requests/team-filter";
import { TeamFilterForm } from "@/features/requests/team-filter-form";
import { getTeamMembers, getTeamRequestPage } from "@/features/requests/team-requests";
import { assigneeLabel } from "@/features/requests/team-text";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Talepler" };

// Bu klasöre loading.tsx konmaz: konursa yetkisiz istek 404 yerine 200 koduyla yanıtlanır.
export default async function TeamRequestsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRole("staff", "admin");
  const parsed = parseTeamFilter(await searchParams);
  const filter: TeamFilter = parsed.assignee === user.id ? { ...parsed, assignee: "mine" } : parsed;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-title">Talepler</h1>
      <Filters filter={filter} viewerId={user.id} />
      {/* key: süzgeç veya sayfa değişince iskelet yeniden gösterilir. */}
      <Suspense key={teamListHref(filter)} fallback={<RequestListSkeleton />}>
        <RequestPage filter={filter} />
      </Suspense>
    </div>
  );
}

// Kendi bileşenindedir: çalışan listesi beklenirken talepler de istenir.
async function Filters({ filter, viewerId }: { filter: TeamFilter; viewerId: string }) {
  return <TeamFilterForm filter={filter} members={await getTeamMembers()} viewerId={viewerId} />;
}

async function RequestPage({ filter }: { filter: TeamFilter }) {
  const { requests, hasNext } = await getTeamRequestPage(filter);
  const { page, ...criteria } = filter;

  if (requests.length === 0) {
    const filtered = Object.values(criteria).some(Boolean);
    return (
      <EmptyRequests>
        {page > 1 ? (
          <>
            <p>Bu sayfada talep yok.</p>
            <Link href={teamListHref(criteria)} className={textLinkClass}>
              İlk sayfaya dön
            </Link>
          </>
        ) : (
          <p>{filtered ? "Bu süzgece uyan talep yok." : "Henüz talep açılmadı."}</p>
        )}
      </EmptyRequests>
    );
  }

  return (
    <>
      <section aria-labelledby="talep-listesi">
        <h2 id="talep-listesi" className="sr-only">
          Talep listesi
        </h2>
        <RequestList
          requests={requests}
          note={(request) => `Öncelik: ${priorityLabels[request.priority]} · Atanan: ${assigneeLabel(request)}`}
        />
      </section>
      <Pager label="Sayfalar" page={page} hasNext={hasNext} href={(next) => teamListHref({ ...criteria, page: next })} />
    </>
  );
}
