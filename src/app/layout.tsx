import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KampüsFix",
  description: "Kampüs arıza ve talep sistemi",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // theme-init.js, hydration öncesinde data-theme ekleyebilir.
    <html lang="tr" suppressHydrationWarning>
      <head>
        {/* Tema ilk boyamadan önce uygulanmalı; bu yüzden bilerek senkron. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme-init.js" />
      </head>
      <body>{children}</body>
    </html>
  );
}
