import { PanelNav } from "@/components/layout/panel-nav";
import { requestListHref } from "@/features/requests/request-filter";
import { teamListHref } from "@/features/requests/team-filter";
import { requireRole } from "@/lib/auth";

// Yalnızca menüyü seçer. Gezinirken yeniden çalışmaz; bu yüzden her sayfa kendi rol kontrolünü yapar.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireRole("student", "staff", "admin");
  return (
    <div className="flex flex-col gap-6">
      <PanelNav
        links={[
          { href: "/panel", label: "Özet" },
          role === "student" ? { href: requestListHref(), label: "Taleplerim" } : { href: teamListHref(), label: "Talepler" },
          { href: "/panel/profil", label: "Profil" },
        ]}
      />
      {children}
    </div>
  );
}
