import Link from "next/link";
import { ThemeSelect } from "@/components/theme/theme-select";
import { appName } from "@/lib/app-info";

const links = [
  { href: "/", label: "Ana sayfa" },
  { href: "/#nasil-calisir", label: "Nasıl çalışır?" },
  { href: "/#durumlar", label: "Durumlar" },
];

const linkClass = "inline-flex min-h-touch items-center rounded-control px-2";

export function SiteHeader() {
  return (
    <header className="border-b border-border bg-card text-card-foreground">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-gutter py-2">
        <Link href="/" className={`${linkClass} -ml-2 text-heading`}>
          {appName}
        </Link>
        <nav aria-label="Ana menü" className="order-last w-full md:order-none md:w-auto md:flex-1">
          <ul className="-mx-2 flex flex-wrap">
            {links.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={`${linkClass} underline-offset-4 hover:underline`}>
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <ThemeSelect />
      </div>
    </header>
  );
}
