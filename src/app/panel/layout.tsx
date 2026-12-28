import { PanelNav } from "@/components/layout/panel-nav";
import { auditHref } from "@/features/admin/audit-filter";
import { userListHref } from "@/features/admin/user-filter";
import { notificationsPath } from "@/features/notifications/notifications-path";
import { getUnreadCount } from "@/features/notifications/own-notifications";
import { requestListHref } from "@/features/requests/request-filter";
import { teamListHref } from "@/features/requests/team-filter";
import { requireRole } from "@/lib/auth";

// Yalnızca menüyü seçer. Gezinirken yeniden çalışmaz; bu yüzden her sayfa kendi rol kontrolünü yapar.
export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { role } = await requireRole("student", "staff", "admin");
  // Suspense içinde değil: iskelet sayfadan önce gönderilirse yetkisiz istek 404 yerine 200 koduyla yanıtlanırdı.
  const count = await getUnreadCount();
  return (
    <div className="flex flex-col gap-6">
      <PanelNav
        links={[
          { href: "/panel", label: "Özet" },
          role === "student" ? { href: requestListHref(), label: "Taleplerim" } : { href: teamListHref(), label: "Talepler", section: "/panel/talepler" },
          { href: notificationsPath, label: "Bildirimler", showsUnread: true },
          ...(role === "admin" ? [{ href: userListHref(), label: "Kullanıcılar" }, { href: auditHref(), label: "Denetim kaydı" }] : []),
          { href: "/panel/profil", label: "Profil" },
        ]}
        unread={{ count }}
      />
      <noscript>
        <p className="rounded-control border border-border bg-card p-3 text-card-foreground">
          Tarayıcında JavaScript kapalı. Menü çalışır ama sayfaların içeriğini görmek ve işlem yapmak için JavaScript’i açıp sayfayı yenile.
        </p>
      </noscript>
      {children}
    </div>
  );
}
