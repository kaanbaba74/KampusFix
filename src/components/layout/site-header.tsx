import { cookies } from "next/headers";
import Link from "next/link";
import { ThemeSelect } from "@/components/theme/theme-select";
import { signOut } from "@/features/auth/actions";
import { appName } from "@/lib/app-info";
import { hasSessionCookie } from "@/lib/supabase/session-cookie";

const links = [
  { href: "/", label: "Ana sayfa" },
  { href: "/#nasil-calisir", label: "Nasıl çalışır?" },
  { href: "/#durumlar", label: "Durumlar" },
];

const linkClass = "inline-flex min-h-touch items-center rounded-control px-2";

export async function SiteHeader() {
  // Yalnızca menüyü seçer, yetki vermez; bu yüzden Supabase'e sorulmaz.
  const signedIn = hasSessionCookie((await cookies()).getAll());
  const accountLinks = signedIn
    ? [{ href: "/panel", label: "Panel" }]
    : [
        { href: "/giris", label: "Giriş yap" },
        { href: "/kayit", label: "Kayıt ol" },
      ];

  return (
    <header className="border-b border-border bg-card text-card-foreground">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-gutter py-2">
        <Link href="/" className={`${linkClass} -ml-2 text-heading`}>
          {appName}
        </Link>
        <nav aria-label="Ana menü" className="order-last w-full md:order-none md:w-auto md:flex-1">
          <ul className="-mx-2 flex flex-wrap">
            {[...links, ...accountLinks].map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={`${linkClass} underline-offset-4 hover:underline`}>
                  {link.label}
                </Link>
              </li>
            ))}
            {signedIn && (
              <li>
                <form action={signOut}>
                  <button type="submit" className={`${linkClass} underline-offset-4 hover:underline`}>
                    Çıkış yap
                  </button>
                </form>
              </li>
            )}
          </ul>
        </nav>
        <ThemeSelect />
      </div>
    </header>
  );
}
