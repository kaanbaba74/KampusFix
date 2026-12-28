import { expect, it } from "vitest";
import { notificationsHref, parseNotificationPage } from "./notification-pages";
import { describeNotification } from "./notification-text";

const request = { title: "Lamba yanmıyor" };

it("bildirim metni", () => {
  expect(describeNotification({ kind: "request_status_changed", new_status: "resolved", request })).toBe(
    "“Lamba yanmıyor” talebinin yeni durumu: Çözüldü.",
  );
  expect(describeNotification({ kind: "request_assigned", new_status: null, request })).toBe("“Lamba yanmıyor” talebi sana atandı.");
  expect(describeNotification({ kind: "request_status_changed", new_status: "closed", request: null })).toBe(
    "Bir talebinin yeni durumu: Kapandı.",
  );
});

it("sayfa numarası", () => {
  expect(["2", "0", "-1", "99999", "x", undefined, ["2", "3"]].map((sayfa) => parseNotificationPage({ sayfa }))).toEqual([2, 1, 1, 1, 1, 1, 1]);
  expect([notificationsHref(), notificationsHref(3)]).toEqual(["/panel/bildirimler", "/panel/bildirimler?sayfa=3"]);
});
