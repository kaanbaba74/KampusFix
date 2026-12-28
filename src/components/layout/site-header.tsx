import { cookies } from "next/headers";
import Link from "next/link";
import { MenuDetails } from "@/components/layout/menu-details";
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
const menuItemClass = `${linkClass} w-full underline-offset-4 hover:underline`;

export async function SiteHeader() {
  // Yalnızca menüyü seçer, yetki vermez; bu yüzden Supabase'e sorulmaz.
  const signedIn = hasSessionCookie((await cookies()).getAll());
  const accountLinks = signedIn
    ? [{ href: "/panel", label: "Panel" }]
    : [
        { href: "/giris", label: "Giriş yap" },
        { href: "/kayit", label: "Kayıt ol" },
      ];

  const items = [...links, ...accountLinks].map((link) => (
    <li key={link.href}>
      <Link href={link.href} className={menuItemClass}>
        {link.label}
      </Link>
    </li>
  ));
  if (signedIn) {
    items.push(
      <li key="cikis">
        <form action={signOut}>
          <button type="submit" className={menuItemClass}>
            Çıkış yap
          </button>
        </form>
      </li>,
    );
  }

  return (
    <header className="relative border-b border-border bg-card text-card-foreground">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 px-gutter py-2">
        <Link href="/" className={`${linkClass} -ml-2 text-heading`}>
          {appName}
        </Link>
        <nav aria-label="Ana menü" className="md:flex-1">
          <MenuDetails summary="Menü" className="md:hidden">
            <ul className="-mx-2 mb-2 flex flex-col">{items}</ul>
            <ThemeSelect />
          </MenuDetails>
          <ul className="-mx-2 hidden flex-wrap md:flex">{items}</ul>
        </nav>
        <div className="hidden md:block">
          <ThemeSelect />
        </div>
      </div>
    </header>
  );
}
