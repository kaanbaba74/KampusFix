"use client";

import { useEffect } from "react";
import { clearDraft, useStoredDraft } from "./draft-storage";

/** Bekleyen taslak varsa bilgi verir. Form içinde kullanılınca giriş, kişiyi yeni talep sayfasına götürür. */
export function DraftNotice({ children }: { children: React.ReactNode }) {
  if (!useStoredDraft()) return null;
  return (
    <>
      <input type="hidden" name="devam" value="talep" />
      <p role="status" className="rounded-control bg-accent p-3 text-accent-foreground">
        {children}
      </p>
    </>
  );
}

/** Talep gönderilince ve çıkış yapılınca taslak silinir. */
export function ClearDraft() {
  useEffect(clearDraft, []);
  return null;
}
