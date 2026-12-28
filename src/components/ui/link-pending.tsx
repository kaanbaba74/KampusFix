"use client";

import { useLinkStatus } from "next/link";

/** Link'in içine konur; yeni sayfa gelene kadar tıklamanın alındığını gösterir. Yeri hep ayrılıdır, metin kaymaz. */
export function LinkPending() {
  const { pending } = useLinkStatus();
  return (
    <span
      aria-hidden="true"
      className={`ml-2 size-2 shrink-0 rounded-full bg-current ${pending ? "animate-pulse" : "invisible"}`}
    />
  );
}
