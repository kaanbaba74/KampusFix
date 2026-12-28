"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { notificationsPath } from "./notification-pages";

// Menü gezinirken sunucuda yeniden çizilmez; bu yüzden sayı her sayfa değişiminde küçük bir istekle yenilenir.
export type UnreadCount = { count: number | null };

/** initial her sunucu çiziminde yeni bir nesnedir; aynı sayı gelse de yenilendiği böyle anlaşılır. */
export function useUnreadCount(initial: UnreadCount) {
  const pathname = usePathname();
  const shownPath = useRef(pathname);
  const [latest, setLatest] = useState<UnreadCount & { initial: UnreadCount }>();

  useEffect(() => {
    if (shownPath.current === pathname) return;
    shownPath.current = pathname;
    const request = new AbortController();
    fetch(`${notificationsPath}/sayi`, { signal: request.signal, redirect: "error" })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: UnreadCount | null) => {
        if (typeof body?.count === "number") setLatest({ count: body.count, initial });
      })
      // Sayı yenilenemezse eskisi kalır; sayfa kullanılmaya devam eder.
      .catch(() => {});
    return () => request.abort();
  }, [pathname, initial]);

  // İşlemden sonra sunucu yeni sayı gönderirse o geçerlidir.
  return latest?.initial === initial ? latest.count : initial.count;
}

export function UnreadBadge({ count }: UnreadCount) {
  if (!count) return null;
  return (
    <span className="ml-2 inline-flex min-w-6 justify-center rounded-control bg-primary px-1 text-sm font-semibold text-primary-foreground">
      {count > 99 ? "99+" : count}
      <span className="sr-only"> okunmamış</span>
    </span>
  );
}
