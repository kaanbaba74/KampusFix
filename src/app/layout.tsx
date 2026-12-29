import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Logo } from "@/components/layout/logo";
import { SiteHeader } from "@/components/layout/site-header";
import { textLinkClass } from "@/components/ui/text-link-class";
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
          className="absolute left-2 top-2 z-30 inline-flex min-h-touch -translate-y-20 items-center rounded-control bg-primary px-4 text-primary-foreground focus:translate-y-0"
        >
          İçeriğe geç
        </a>
        <SiteHeader />
        <main id="icerik" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-gutter py-section">
          {children}
        </main>
        <footer className="border-t border-border bg-card text-card-foreground">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-gutter py-6 text-sm text-muted-foreground">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="text-base text-card-foreground">
                <Logo />
              </span>
              <p>Kampüs arıza ve talep sistemi</p>
            </div>
            <Link href="/aydinlatma" className={textLinkClass}>
              Aydınlatma metni
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
