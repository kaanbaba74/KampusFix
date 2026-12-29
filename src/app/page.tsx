import { cookies } from "next/headers";
import Link from "next/link";
import { buttonClass } from "@/components/ui/button-class";
import { Icon } from "@/components/ui/icon";
import { QuickRequestForm } from "@/features/requests/quick-request-form";
import { hasSessionCookie } from "@/lib/supabase/session-cookie";

export default async function HomePage() {
  // Yalnızca görünümü seçer, yetki vermez.
  const signedIn = hasSessionCookie((await cookies()).getAll());
  return (
    <div className="flex flex-col gap-section">
      <section className="relative isolate flex flex-col items-center gap-5 overflow-hidden rounded-card border border-border bg-card px-5 py-10 text-center text-card-foreground shadow-sm sm:px-8 sm:py-12">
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
        {signedIn && (
          <Link href="/panel" className={buttonClass}>
            <Icon name="list" />
            Panele git
          </Link>
        )}
      </section>

      {!signedIn && (
        <section aria-labelledby="ariza-bildir" className="flex flex-col gap-5 rounded-card border border-border bg-card p-5 text-card-foreground shadow-sm sm:p-6">
          <h2 id="ariza-bildir" className="text-heading">
            Arıza bildir
          </h2>
          <QuickRequestForm />
        </section>
      )}
    </div>
  );
}
