import type { Metadata } from "next";
import { connection } from "next/server";
import { SiteHeader } from "@/components/layout/site-header";
import { appName } from "@/lib/app-info";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: appName, template: `%s | ${appName}` },
  description: "Kampüs arıza ve talep sistemi",
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // CSP nonce her istekte değişir; sayfalar bu yüzden istek anında üretilir.
  await connection();

  return (
    // theme-init.js, hydration öncesinde data-theme ekleyebilir.
    <html lang="tr" suppressHydrationWarning>
      <head>
        {/* Tema ilk boyamadan önce uygulanmalı; bu yüzden bilerek senkron. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme-init.js" />
      </head>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#icerik"
          className="absolute left-2 top-2 inline-flex min-h-touch -translate-y-20 items-center rounded-control bg-primary px-4 text-primary-foreground focus:translate-y-0"
        >
          İçeriğe geç
        </a>
        <SiteHeader />
        <main id="icerik" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-gutter py-section">
          {children}
        </main>
        <footer className="border-t border-border">
          <p className="mx-auto max-w-5xl px-gutter py-4 text-sm text-muted-foreground">
            {appName}: kampüs arıza ve talep sistemi
          </p>
        </footer>
      </body>
    </html>
  );
}
