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

  const list = (className: string) => (
    <ul className={className}>
      {links.map((link) => (
        <li key={link.href}>
          <Link
            href={link.href}
            aria-current={link !== current ? undefined : link.href === pathname ? "page" : "true"}
            className={`flex min-h-touch items-center rounded-control pl-5 pr-1 transition ${link === current ? "bg-accent font-semibold text-accent-foreground" : "font-medium text-muted-foreground hover:bg-muted hover:text-foreground"}`}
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
    <nav aria-label="Panel menüsü" className="relative md:rounded-card md:border md:border-border md:bg-card md:p-1.5 md:text-card-foreground md:shadow-sm">
      <MenuDetails
        className="md:hidden"
        summary={
          <>
            Panel menüsü{current && `: ${current.label}`}
            <UnreadBadge count={count} />
          </>
        }
      >
        {list("flex flex-col gap-1")}
      </MenuDetails>
      {list("hidden gap-1 md:flex md:flex-wrap")}
    </nav>
  );
}
