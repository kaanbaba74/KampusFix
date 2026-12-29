"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

type Props = { summary: React.ReactNode; className?: string; children: React.ReactNode };

// Telefon menüsü. Açılıp kapanmayı tarayıcı yapar, JavaScript kapalıyken de çalışır; buradaki kod yalnızca kendiliğinden kapatır.
export function MenuDetails({ summary, className = "", children }: Props) {
  const details = useRef<HTMLDetailsElement>(null);
  const pathname = usePathname();

  function close() {
    const menu = details.current;
    if (!menu?.open) return;
    // Kapanan menüdeki odak kaybolmasın diye menü düğmesine döner.
    if (menu.contains(document.activeElement)) menu.querySelector("summary")?.focus({ preventScroll: true });
    menu.open = false;
  }

  // Sayfa açılınca kapanır; o zamana kadar seçilen bağlantıdaki yükleniyor işareti görünür.
  useEffect(close, [pathname]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (details.current?.open && !details.current.contains(event.target as Node)) details.current.open = false;
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return (
    <details
      ref={details}
      className={`group ${className}`}
      onKeyDown={(event) => {
        if (event.key === "Escape") close();
      }}
      onBlur={(event) => {
        // Sekme tuşuyla menüden çıkılınca açık menü, odaklanan öğenin üstünü örtmez.
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onClick={(event) => {
        const link = (event.target as Element).closest("a");
        if (link && link.pathname === location.pathname && !event.ctrlKey && !event.metaKey && !event.shiftKey) close();
      }}
    >
      <summary className="flex min-h-touch cursor-pointer list-none gap-2 items-center rounded-control border border-border bg-card px-3 font-medium text-card-foreground shadow-sm [&::-webkit-details-marker]:hidden">
        {summary}
        <span aria-hidden="true" className="ml-auto group-open:rotate-180">
          ▾
        </span>
      </summary>
      <div className="absolute inset-x-0 top-full z-10 border-b border-border bg-card px-gutter py-2 text-card-foreground shadow-lg">
        {children}
      </div>
    </details>
  );
}
