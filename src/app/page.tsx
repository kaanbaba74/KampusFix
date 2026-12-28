import { cookies } from "next/headers";
import Link from "next/link";
import { buttonClass, secondaryButtonClass } from "@/components/ui/button-class";
import { StatusBadge } from "@/features/requests/status-badge";
import type { RequestStatus } from "@/lib/db-enums";
import { hasSessionCookie } from "@/lib/supabase/session-cookie";

const steps = [
  { title: "Bildir", text: "Arızanın yerini ve ne olduğunu yaz, istersen fotoğraf ekle." },
  { title: "Takip et", text: "Talebinin kimde olduğunu ve durumunu gör." },
  { title: "Çözülsün", text: "Personel işi tamamlayınca sonucu talebinde görürsün." },
];

const statuses: { status: RequestStatus; text: string }[] = [
  { status: "new", text: "Talep alındı, henüz kimseye atanmadı." },
  { status: "progress", text: "Personel arızayla ilgileniyor." },
  { status: "resolved", text: "Arıza giderildi." },
  { status: "closed", text: "Talep tamamlandı ve arşivlendi." },
];

export default async function HomePage() {
  // Yalnızca düğmeyi seçer, yetki vermez.
  const signedIn = hasSessionCookie((await cookies()).getAll());
  return (
    <div className="flex flex-col gap-section">
      <section className="flex max-w-2xl flex-col gap-3">
        <h1 className="text-title">Kampüsteki arızayı bildir, çözülene kadar takip et</h1>
        <p className="text-muted-foreground">
          Bozuk lamba, su sızıntısı, kırık sıra ya da internet kesintisi: talepler tek yerde toplanır, kaybolmaz.
        </p>
        <div className="flex flex-wrap gap-3">
          {signedIn ? (
            <Link href="/panel" className={buttonClass}>
              Panele git
            </Link>
          ) : (
            <>
              <Link href="/kayit" className={buttonClass}>
                Kayıt ol
              </Link>
              <Link href="/giris" className={secondaryButtonClass}>
                Giriş yap
              </Link>
            </>
          )}
        </div>
      </section>

      <section id="nasil-calisir" aria-labelledby="nasil-calisir-baslik" className="flex flex-col gap-3">
        <h2 id="nasil-calisir-baslik" className="text-heading">
          Nasıl çalışır?
        </h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-card border border-border bg-card p-4 text-card-foreground">
              <h3 className="font-semibold">
                {index + 1}. {step.title}
              </h3>
              <p className="text-muted-foreground">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="durumlar" aria-labelledby="durumlar-baslik" className="flex flex-col gap-3">
        <h2 id="durumlar-baslik" className="text-heading">
          Talep durumları
        </h2>
        <ul className="grid gap-3 md:grid-cols-2">
          {statuses.map(({ status, text }) => (
            <li key={status} className="flex flex-col items-start gap-1">
              <StatusBadge status={status} />
              <span className="text-muted-foreground">{text}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
