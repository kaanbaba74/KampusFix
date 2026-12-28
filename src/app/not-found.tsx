import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";

export const metadata: Metadata = { title: "Sayfa bulunamadı" };

export default function NotFound() {
  return (
    <div className="flex max-w-2xl flex-col items-start gap-3">
      <h1 className="text-title">Sayfa bulunamadı</h1>
      <p className="text-muted-foreground">Adres yanlış yazılmış ya da sayfa kaldırılmış olabilir.</p>
      <Link href="/" className={buttonClass}>
        Ana sayfaya dön
      </Link>
    </div>
  );
}
