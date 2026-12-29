import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClass } from "@/components/ui/button-class";
import { Icon, IconTile } from "@/components/ui/icon";
import { LinkPending } from "@/components/ui/link-pending";
import { textLinkClass } from "@/components/ui/text-link-class";
import { getOwnRequestOverview } from "@/features/requests/own-requests";
import { requestListHref } from "@/features/requests/request-filter";
import { EmptyRequests, RequestList, RequestListSkeleton } from "@/features/requests/request-list";
import { teamListHref } from "@/features/requests/team-filter";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Panel" };

const teamShortcuts = [
  { label: "Bana atananlar", text: "Üstlendiğin işler", icon: "user", href: teamListHref({ assignee: "mine" }) },
  { label: "Atanmamış yeni talepler", text: "Sahibini bekleyenler", icon: "inbox", href: teamListHref({ status: "new", assignee: "none" }) },
  { label: "Bütün talepler", text: "Süzüp ara", icon: "list", href: teamListHref() },
] as const;

export default async function PanelPage() {
  const { role } = await requireRole("student", "staff", "admin");
  if (role !== "student") {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-title">Panel</h1>
        <p className="text-muted-foreground">Hangi taleplerle başlamak istersin?</p>
        <ul className="grid gap-4 md:grid-cols-3">
          {teamShortcuts.map(({ label, text, icon, href }) => (
            <li key={label}>
              <Link
                href={href}
                className="flex h-full items-center gap-4 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm transition hover:border-primary hover:shadow-md"
              >
                <IconTile name={icon} />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold">{label}</span>
                  <span aria-hidden="true" className="text-sm text-muted-foreground">
                    {text}
                  </span>
                </span>
                <LinkPending />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title">Panel</h1>
        <Link href="/panel/talepler/yeni" className={buttonClass}>
          <Icon name="plus" />
          Yeni talep
        </Link>
      </div>
      <Suspense fallback={<RequestListSkeleton />}>
        <Overview />
      </Suspense>
    </div>
  );
}

async function Overview() {
  const { open, openCount, finished } = await getOwnRequestOverview();
  return (
    <>
      <section aria-labelledby="acik-talepler" className="flex flex-col gap-3">
        <h2 id="acik-talepler" className="text-heading">
          Açık taleplerin ({openCount})
        </h2>
        {open.length > 0 ? (
          <RequestList requests={open} />
        ) : (
          <EmptyRequests>
            <p>Açık talebin yok. Kampüste bir arıza görürsen yeni talep açabilirsin.</p>
          </EmptyRequests>
        )}
      </section>
      {finished.length > 0 && (
        <section aria-labelledby="sonuclananlar" className="flex flex-col gap-3">
          <h2 id="sonuclananlar" className="text-heading">
            Son sonuçlananlar
          </h2>
          <RequestList requests={finished} />
        </section>
      )}
      <p>
        <Link href={requestListHref()} className={textLinkClass}>
          Bütün taleplerimi gör
        </Link>
      </p>
    </>
  );
}
