import { PanelNav } from "@/components/layout/panel-nav";
import { requireRole } from "@/lib/auth";

// Yalnızca menüyü seçer. Gezinirken yeniden çalışmaz; bu yüzden her sayfa kendi rol kontrolünü yapar.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireRole("student", "staff", "admin");
  return (
    <div className="flex flex-col gap-6">
      <PanelNav
        links={[
          { href: "/panel", label: "Özet" },
          ...(role === "student" ? [{ href: "/panel/talepler", label: "Taleplerim" }] : []),
          { href: "/panel/profil", label: "Profil" },
        ]}
      />
      {children}
    </div>
  );
}
