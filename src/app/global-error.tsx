"use client";

import { useLayoutEffect } from "react";
import { ErrorMessage } from "@/components/error-message";
import { applyTheme, readStoredTheme } from "@/components/theme/theme";
import "./globals.css";

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  // Kök layout'un yerini aldığı için kayıtlı tema burada yeniden uygulanır.
  useLayoutEffect(() => applyTheme(readStoredTheme()), []);

  return (
    <html lang="tr" suppressHydrationWarning>
      <body>
        <title>Hata | KampüsFix</title>
        <main className="mx-auto max-w-5xl px-gutter py-section">
          <ErrorMessage error={error} retry={retry} />
        </main>
      </body>
    </html>
  );
}
