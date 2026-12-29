import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";
import { Icon, IconTile } from "@/components/ui/icon";
import { StatusBadge } from "@/features/requests/status-badge";
import type { RequestStatus } from "@/lib/db-enums";

export const metadata: Metadata = { title: "Nasıl çalışır?" };

const steps = [
  { icon: "megaphone", title: "Bildir", text: "Arızanın yerini ve ne olduğunu yaz, giriş yapıp gönder. İstersen fotoğraf ekle." },
  { icon: "clock", title: "Takip et", text: "Talebinin kimde olduğunu ve durumunu gör." },
  { icon: "check", title: "Çözülsün", text: "Personel işi tamamlayınca sonucu talebinde görürsün." },
] as const;

const statuses: { status: RequestStatus; text: string }[] = [
  { status: "new", text: "Talep alındı, henüz kimseye atanmadı." },
  { status: "progress", text: "Personel arızayla ilgileniyor." },
  { status: "resolved", text: "Arıza giderildi." },
  { status: "closed", text: "Talep tamamlandı ve arşivlendi." },
];

export default function HowItWorksPage() {
  return (
    <div className="flex flex-col gap-section">
      <h1 className="text-title">Nasıl çalışır?</h1>
      <section aria-labelledby="adimlar" className="flex flex-col gap-4">
        <h2 id="adimlar" className="text-heading">
          Adımlar
        </h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="flex flex-col gap-3 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm">
              <IconTile name={step.icon} />
              <h3 className="font-semibold">
                {index + 1}. {step.title}
              </h3>
              <p className="text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="durumlar" className="flex flex-col gap-4">
        <h2 id="durumlar" className="text-heading">
          Talep durumları
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {statuses.map(({ status, text }) => (
            <li key={status} className="flex flex-col items-start gap-3 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm">
              <StatusBadge status={status} />
              <span className="text-sm text-muted-foreground">{text}</span>
            </li>
          ))}
        </ul>
      </section>
      <Link href="/" className={`${buttonClass} self-start`}>
        <Icon name="megaphone" />
        Arıza bildir
      </Link>
    </div>
  );
}
