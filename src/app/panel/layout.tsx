import { PanelNav } from "@/components/layout/panel-nav";
import { auditHref } from "@/features/admin/audit-filter";
import { userListHref } from "@/features/admin/user-filter";
import { notificationsPath } from "@/features/notifications/notification-pages";
import { getUnreadCount } from "@/features/notifications/own-notifications";
import { UnreadBadge } from "@/features/notifications/unread-badge";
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
          role === "student" ? { href: requestListHref(), label: "Taleplerim" } : { href: teamListHref(), label: "Talepler" },
          { href: notificationsPath, label: "Bildirimler", badge: <UnreadBadge initial={{ count }} /> },
          ...(role === "admin" ? [{ href: userListHref(), label: "Kullanıcılar" }, { href: auditHref(), label: "Denetim kaydı" }] : []),
          { href: "/panel/profil", label: "Profil" },
        ]}
      />
      {children}
    </div>
  );
}
