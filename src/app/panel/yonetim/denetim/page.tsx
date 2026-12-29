import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pager } from "@/components/ui/pager";
import { textLinkClass } from "@/components/ui/text-link-class";
import { auditHref, parseAuditFilter, type AuditFilter } from "@/features/admin/audit-filter";
import { AuditFilterForm } from "@/features/admin/audit-filter-form";
import { getAuditPage } from "@/features/admin/audit-log";
import { actorLabel, auditActionLabels, describeAudit, targetLabel } from "@/features/admin/audit-text";
import { userHref } from "@/features/admin/user-filter";
import { requestDetailHref } from "@/features/requests/detail-pages";
import { TimelineSkeleton } from "@/features/requests/request-timeline";
import { getTeamMembers } from "@/features/requests/team-requests";
import { requireRole } from "@/lib/auth";
import { formatDateTime } from "@/lib/format-date";

export const metadata: Metadata = { title: "Denetim kaydı" };

const cardClass = "flex flex-col items-start gap-2 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm";

// Bu klasöre loading.tsx konmaz: konursa yetkisiz istek 404 yerine 200 koduyla yanıtlanır.
export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole("admin");
  const filter = parseAuditFilter(await searchParams);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-title">Denetim kaydı</h1>
        <p className="text-muted-foreground">Bu kayıtlar değiştirilemez ve silinemez.</p>
      </div>
      <Filters filter={filter} />
      {/* key: süzgeç veya sayfa değişince iskelet yeniden gösterilir. */}
      <Suspense key={auditHref(filter)} fallback={<TimelineSkeleton label="Denetim kaydı yükleniyor" />}>
        <AuditList filter={filter} />
      </Suspense>
    </div>
  );
}

// Kendi bileşenindedir: çalışan listesi beklenirken kayıtlar da istenir.
async function Filters({ filter }: { filter: AuditFilter }) {
  return <AuditFilterForm filter={filter} members={await getTeamMembers()} />;
}

async function AuditList({ filter }: { filter: AuditFilter }) {
  const { entries, hasNext } = await getAuditPage(filter);
  const { page, ...criteria } = filter;
  if (entries.length === 0) {
    const filtered = Object.values(criteria).some(Boolean);
    return (
      <div className={cardClass}>
        <p>{page > 1 ? "Bu sayfada kayıt yok." : filtered ? "Bu süzgece uyan kayıt yok." : "Henüz kayıt yok."}</p>
        {page > 1 && (
          <Link href={auditHref(criteria)} className={textLinkClass}>
            İlk sayfaya dön
          </Link>
        )}
      </div>
    );
  }
  return (
    <>
      <ol aria-label="Denetim kayıtları" className="flex flex-col gap-3">
        {entries.map((entry) => {
          const href = entry.action === "profile.role_changed" ? userHref(entry.record_id) : requestDetailHref(entry.record_id);
          return (
            <li key={entry.id} className={cardClass}>
              <p className="text-sm text-muted-foreground">
                {auditActionLabels[entry.action]} · <time dateTime={entry.created_at}>{formatDateTime(entry.created_at)}</time>
              </p>
              <p className="max-w-full wrap-anywhere">{describeAudit(entry)}</p>
              <p className="max-w-full text-sm wrap-anywhere">İşlemi yapan: {actorLabel(entry)}</p>
              {entry.target_exists ? (
                <Link href={href} prefetch={false} className={`${textLinkClass} max-w-full wrap-anywhere`}>
                  {targetLabel(entry)}
                </Link>
              ) : (
                <p className="text-sm">{targetLabel(entry)}</p>
              )}
            </li>
          );
        })}
      </ol>
      <Pager label="Kayıt sayfaları" page={page} hasNext={hasNext} href={(next) => auditHref({ ...criteria, page: next })} />
    </>
  );
}
