"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkPending } from "@/components/ui/link-pending";
import { UnreadBadge, useUnreadCount, type UnreadCount } from "@/features/notifications/unread-badge";
import { findCurrent, type PanelLink } from "./current-link";
import { MenuDetails } from "./menu-details";

export function PanelNav({ links, unread }: { links: PanelLink[]; unread: UnreadCount }) {
  const pathname = usePathname();
  const count = useUnreadCount(unread);
  const current = findCurrent(links, pathname);

  const list = (className: string, currentClass: string, otherClass: string) => (
    <ul className={className}>
      {links.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            aria-current={link !== current ? undefined : link.href === pathname ? "page" : "true"}
            className={`flex min-h-touch items-center px-2 ${link === current ? currentClass : otherClass}`}
          >
            {link.label}
            {link.showsUnread && <UnreadBadge count={count} />}
            <LinkPending />
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <nav aria-label="Panel menüsü" className="relative md:border-b md:border-border">
      <MenuDetails
        className="md:hidden"
        summary={
          <>
            Panel menüsü{current && `: ${current.label}`}
            <UnreadBadge count={count} />
          </>
        }
      >
        {list("flex flex-col", "border-l-4 border-primary font-semibold", "border-l-4 border-transparent hover:underline")}
      </MenuDetails>
      {list("hidden gap-x-2 md:flex md:flex-wrap", "border-b-2 border-primary font-semibold", "border-b-2 border-transparent hover:underline")}
    </nav>
  );
}
