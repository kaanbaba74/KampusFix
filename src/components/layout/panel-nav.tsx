"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function PanelNav({ links }: { links: { href: string; label: string; badge?: React.ReactNode }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Panel menüsü" className="border-b border-border">
      <ul className="flex flex-wrap gap-x-2">
        {links.map(({ href, label, badge }) => {
          const isCurrent = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={isCurrent ? "page" : undefined}
                className={`inline-flex min-h-touch items-center border-b-2 px-2 ${
                  isCurrent ? "border-primary font-semibold" : "border-transparent hover:underline"
                }`}
              >
                {label}
                {badge}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
