import type { Metadata } from "next";
import Link from "next/link";
import { textLinkClass } from "@/components/ui/text-link-class";
import { requestListHref } from "@/features/requests/request-filter";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni talep" };

export default async function NewRequestPage() {
  await requireRole("student");
  return (
    <div className="flex max-w-2xl flex-col items-start gap-3">
      <h1 className="text-title">Yeni talep</h1>
      <p className="text-muted-foreground">Talep formu yakında bu sayfada açılacak.</p>
      <Link href={requestListHref()} className={textLinkClass}>
        Taleplerime dön
      </Link>
    </div>
  );
}
