import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Pager } from "@/components/ui/pager";
import { textLinkClass } from "@/components/ui/text-link-class";
import { MarkAllForm, NotificationActions } from "@/features/notifications/notification-forms";
import { notificationsHref, parseNotificationPage } from "@/features/notifications/notification-pages";
import { describeNotification } from "@/features/notifications/notification-text";
import { getNotificationPage, getUnreadCount } from "@/features/notifications/own-notifications";
import { requestDetailHref } from "@/features/requests/detail-pages";
import { TimelineSkeleton } from "@/features/requests/request-timeline";
import { requireRole } from "@/lib/auth";
import { formatDateTime } from "@/lib/format-date";

export const metadata: Metadata = { title: "Bildirimler" };

const cardClass = "flex flex-col items-start gap-3 rounded-card border bg-card p-5 text-card-foreground shadow-sm";

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRole("student", "staff", "admin");
  const page = parseNotificationPage(await searchParams);
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-title">Bildirimler</h1>
      {/* key: sayfa değişince iskelet yeniden gösterilir. */}
      <Suspense key={page} fallback={<TimelineSkeleton label="Bildirimler yükleniyor" />}>
        <NotificationList page={page} />
      </Suspense>
    </div>
  );
}

async function NotificationList({ page }: { page: number }) {
  const [{ notifications, hasNext }, unread] = await Promise.all([getNotificationPage(page), getUnreadCount()]);
  if (notifications.length === 0) {
    return (
      <div className={`${cardClass} border-border`}>
        <p>{page > 1 ? "Bu sayfada bildirim yok." : "Henüz bildirimin yok. Taleplerinle ilgili gelişmeler burada görünür."}</p>
        {page > 1 && (
          <Link href={notificationsHref()} className={textLinkClass}>
            İlk sayfaya dön
          </Link>
        )}
      </div>
    );
  }

  return (
    <>
      {page === 1 && <MarkAllForm upTo={notifications[0].created_at} unread={unread ?? 0} />}
      <ol aria-label="Bildirimler" className="flex flex-col gap-3">
        {notifications.map((notification) => {
          const { id, is_read: isRead, created_at: time } = notification;
          return (
            <li key={id} className={`${cardClass} ${isRead ? "border-border" : "border-primary"}`}>
              <p id={`bildirim-${id}`} className={`max-w-full wrap-anywhere ${isRead ? "" : "font-semibold"}`}>
                {!isRead && <span className="text-primary">Okunmadı · </span>}
                {describeNotification(notification)}
              </p>
              <p className="text-sm text-muted-foreground">
                <time dateTime={time}>{formatDateTime(time)}</time>
              </p>
              <NotificationActions
                notificationId={id}
                isRead={isRead}
                requestHref={requestDetailHref(notification.request_id)}
                describedBy={`bildirim-${id}`}
              />
            </li>
          );
        })}
      </ol>
      <Pager label="Bildirim sayfaları" page={page} hasNext={hasNext} href={notificationsHref} />
    </>
  );
}
