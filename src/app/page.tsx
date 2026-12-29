import { cookies } from "next/headers";
import Link from "next/link";
import { buttonClass, secondaryButtonClass } from "@/components/ui/button-class";
import { Icon, IconTile } from "@/components/ui/icon";
import { StatusBadge } from "@/features/requests/status-badge";
import type { RequestStatus } from "@/lib/db-enums";
import { hasSessionCookie } from "@/lib/supabase/session-cookie";

const steps = [
  { icon: "megaphone", title: "Bildir", text: "Arızanın yerini ve ne olduğunu yaz, istersen fotoğraf ekle." },
  { icon: "clock", title: "Takip et", text: "Talebinin kimde olduğunu ve durumunu gör." },
  { icon: "check", title: "Çözülsün", text: "Personel işi tamamlayınca sonucu talebinde görürsün." },
] as const;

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
      <section className="relative isolate flex flex-col items-center gap-5 overflow-hidden rounded-card border border-border bg-card px-5 py-12 text-center text-card-foreground shadow-sm sm:px-8 sm:py-20">
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(var(--border)_1px,transparent_1px)] bg-size-[20px_20px] opacity-60"
        />
        <div aria-hidden="true" className="absolute -right-24 -top-32 -z-10 size-96 rounded-full bg-accent blur-3xl" />
        <div aria-hidden="true" className="absolute -bottom-32 -left-24 -z-10 size-96 rounded-full bg-accent blur-3xl" />
        <p className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-foreground">
          <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
          Daha yaşanabilir bir kampüs için
        </p>
        <h1 className="max-w-3xl text-hero text-balance">
          Kampüsteki arızayı bildir, <span className="text-primary">çözülene kadar takip et</span>
        </h1>
        <p className="max-w-2xl text-lg text-muted-foreground text-pretty">
          Bozuk lamba, su sızıntısı, kırık sıra ya da internet kesintisi: talepler tek yerde toplanır, kaybolmaz.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          {signedIn ? (
            <Link href="/panel" className={buttonClass}>
              <Icon name="list" />
              Panele git
            </Link>
          ) : (
            <>
              <Link href="/kayit" className={buttonClass}>
                <Icon name="plus" />
                Kayıt ol
              </Link>
              <Link href="/giris" className={secondaryButtonClass}>
                Giriş yap
              </Link>
            </>
          )}
        </div>
      </section>

      <section id="nasil-calisir" aria-labelledby="nasil-calisir-baslik" className="flex flex-col gap-4">
        <h2 id="nasil-calisir-baslik" className="text-heading">
          Nasıl çalışır?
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

      <section id="durumlar" aria-labelledby="durumlar-baslik" className="flex flex-col gap-4">
        <h2 id="durumlar-baslik" className="text-heading">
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
    </div>
  );
}
