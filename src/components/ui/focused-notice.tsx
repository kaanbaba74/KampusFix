"use client";

import { useEffect, useRef } from "react";

// Sayfa değişiminden sonra gösterilen başarı bildirimi. Odak buraya gelir; ekran okuyucu metni okur.
export function FocusedNotice({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <p
      ref={ref}
      role="status"
      tabIndex={-1}
      className="rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm"
    >
      {children}
    </p>
  );
}
