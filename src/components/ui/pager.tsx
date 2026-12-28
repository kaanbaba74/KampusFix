import Link from "next/link";
import { secondaryButtonClass } from "@/components/ui/button-class";
import { LinkPending } from "@/components/ui/link-pending";

type Props = { label: string; page: number; hasNext: boolean; href: (page: number) => string };

export function Pager({ label, page, hasNext, href }: Props) {
  if (page === 1 && !hasNext) return null;
  return (
    <nav aria-label={label} className="flex flex-wrap items-center gap-3">
      {page > 1 && (
        <Link href={href(page - 1)} className={secondaryButtonClass}>
          Önceki
          <LinkPending />
        </Link>
      )}
      <span>Sayfa {page}</span>
      {hasNext && (
        <Link href={href(page + 1)} className={secondaryButtonClass}>
          Sonraki
          <LinkPending />
        </Link>
      )}
    </nav>
  );
}
