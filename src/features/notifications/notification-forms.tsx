"use client";

import Link from "next/link";
import { useState } from "react";
import { secondaryButtonClass } from "@/components/ui/button-class";
import { ChangeForm } from "@/components/ui/change-form";
import { LinkPending } from "@/components/ui/link-pending";
import { markAllNotificationsRead, markNotificationRead, openNotification } from "./actions";

const buttonClass = `${secondaryButtonClass} disabled:opacity-60`;

type ActionsProps = {
  notificationId: string;
  isRead: boolean;
  requestHref: string;
  /** Aynı adlı düğmeleri ekran okuyucuda ayıran bildirim metninin kimliği */
  describedBy: string;
};

export function NotificationActions({ notificationId, isRead, requestHref, describedBy }: ActionsProps) {
  // Bildirim şimdi okunduysa form kalır, sonuç mesajı ve odak kaybolmaz.
  const [wasRead] = useState(isRead);
  const fields = { notificationId };
  return (
    <div className="flex flex-wrap items-start gap-3">
      {isRead ? (
        <Link href={requestHref} prefetch={false} aria-describedby={describedBy} className={secondaryButtonClass}>
          Talebi aç
          <LinkPending />
        </Link>
      ) : (
        <ChangeForm action={openNotification} fields={fields}>
          {(_state, pending) => (
            <button type="submit" disabled={pending} aria-describedby={describedBy} className={buttonClass}>
              Talebi aç
            </button>
          )}
        </ChangeForm>
      )}
      {!wasRead && (
        <ChangeForm action={markNotificationRead} fields={fields}>
          {(_state, pending) =>
            !isRead && (
              <button type="submit" disabled={pending} aria-describedby={describedBy} className={buttonClass}>
                Okundu say
              </button>
            )
          }
        </ChangeForm>
      )}
    </div>
  );
}

export function MarkAllForm({ upTo, unread }: { upTo: string; unread: number }) {
  const [shown, setShown] = useState(unread > 0);
  if (unread > 0 && !shown) setShown(true);
  if (!shown) return null;
  return (
    <ChangeForm action={markAllNotificationsRead} fields={{ upTo }} label="Bütün bildirimleri okundu say">
      {(_state, pending) =>
        unread > 0 && (
          <button type="submit" disabled={pending} className={buttonClass}>
            {pending ? "Kaydediliyor…" : "Tümünü okundu say"}
          </button>
        )
      }
    </ChangeForm>
  );
}
