import { expect, it } from "vitest";
import { auditActions, auditHref, parseAuditFilter } from "./audit-filter";
import { actorLabel, describeAudit, targetLabel } from "./audit-text";

const actor = "00000000-0000-4000-8000-000000000001";

it("süzgeç: geçersiz değer yok sayılır, adres geri okunur", () => {
  expect(parseAuditFilter({ islem: "silme", kisi: "1", baslangic: "2026-13-01", bitis: "dün", sayfa: "0" })).toEqual({ page: 1 });
  expect(parseAuditFilter({ islem: ["durum"], kisi: "", baslangic: "", bitis: "2026-02-30" })).toEqual({ page: 1 });
  expect(auditHref()).toBe("/panel/yonetim/denetim");
  for (const action of auditActions) {
    const filter = { action, actor, from: "2026-12-01", to: "2026-12-02", page: 3 };
    expect(parseAuditFilter(Object.fromEntries(new URL(auditHref(filter), "http://x").searchParams))).toEqual(filter);
  }
});

it("kayıt metni", () => {
  expect(describeAudit({ action: "profile.role_changed", old_value: "student", new_value: "staff" })).toBe("Rol “Öğrenci” iken “Personel” oldu.");
  expect(describeAudit({ action: "request.assignee_changed", old_value: null, new_value: "Ekin" })).toBe("Atanan kişi: Ekin.");
  expect(actorLabel({ actor_id: null, actor_name: null })).toBe("Silinmiş hesap veya sistem");
  expect(actorLabel({ actor_id: actor, actor_name: null })).toBe("Adı girilmemiş kişi (0000)");
  expect(targetLabel({ action: "request.status_changed", target_name: "Lamba", target_exists: true })).toBe("Talep: Lamba");
  expect(targetLabel({ action: "request.status_changed", target_name: null, target_exists: false })).toBe("Silinmiş talep");
  expect(targetLabel({ action: "profile.role_changed", target_name: null, target_exists: true })).toBe("Kişi: adı girilmemiş");
  expect(targetLabel({ action: "profile.role_changed", target_name: null, target_exists: false })).toBe("Silinmiş hesap");
});
