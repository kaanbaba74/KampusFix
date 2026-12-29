import { cookies } from "next/headers";
import Link from "next/link";
import { Logo } from "@/components/layout/logo";
import { MenuDetails } from "@/components/layout/menu-details";
import { ThemeSelect } from "@/components/theme/theme-select";
import { signOut } from "@/features/auth/actions";
import { hasSessionCookie } from "@/lib/supabase/session-cookie";

const linkClass = "inline-flex min-h-touch items-center rounded-control px-3";
const menuItemClass = `${linkClass} w-full font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground`;
const mainItemClass = `${linkClass} w-full bg-accent font-semibold text-accent-foreground transition hover:bg-primary hover:text-primary-foreground`;
const signInItemClass = `${linkClass} w-full bg-sign-in font-semibold text-sign-in-foreground transition hover:bg-sign-in/90`;

function itemClass(href: string) {
  if (href === "/giris") return signInItemClass;
  return href === "/panel" || href === "/kayit" ? mainItemClass : menuItemClass;
}

export async function SiteHeader() {
  // Yalnızca menüyü seçer, yetki vermez; bu yüzden Supabase'e sorulmaz.
  const signedIn = hasSessionCookie((await cookies()).getAll());
  const links = [
    { href: "/", label: signedIn ? "Ana sayfa" : "Arıza bildir" },
    { href: "/nasil-calisir", label: "Nasıl çalışır?" },
  ];
  const accountLinks = signedIn
    ? [{ href: "/panel", label: "Panel" }]
    : [
        { href: "/giris", label: "Giriş yap" },
        { href: "/kayit", label: "Kayıt ol" },
      ];

  const items = [...links, ...accountLinks].map((link) => (
    <li key={link.href}>
      <Link href={link.href} className={itemClass(link.href)}>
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
    <header className="sticky top-0 z-20 border-b border-border bg-card text-card-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-gutter py-2">
        <Link href="/" className="inline-flex min-h-touch items-center text-heading">
          <Logo />
        </Link>
        <nav aria-label="Ana menü" className="md:flex-1">
          <MenuDetails summary="Menü" className="md:hidden">
            <ul className="-mx-2 mb-2 flex flex-col gap-1">{items}</ul>
            <ThemeSelect />
          </MenuDetails>
          <ul className="hidden flex-wrap gap-1 md:flex">{items}</ul>
        </nav>
        <div className="hidden md:block">
          <ThemeSelect />
        </div>
      </div>
    </header>
  );
}
