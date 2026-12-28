import { randomUUID } from "node:crypto";
import type { Metadata } from "next";
import Link from "next/link";
import { textLinkClass } from "@/components/ui/text-link-class";
import { requestListHref } from "@/features/requests/request-filter";
import { RequestForm } from "@/features/requests/request-form";
import { requireRole } from "@/lib/auth";

export const metadata: Metadata = { title: "Yeni talep" };

export default async function NewRequestPage() {
  await requireRole("student");
  return (
    <div className="flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <h1 className="text-title">Yeni talep</h1>
        <p className="text-muted-foreground">Fotoğraf dışındaki bütün alanlar zorunlu.</p>
      </div>
      <RequestForm submissionId={randomUUID()} />
      <Link href={requestListHref()} className={textLinkClass}>
        Taleplerime dön
      </Link>
    </div>
  );
}
